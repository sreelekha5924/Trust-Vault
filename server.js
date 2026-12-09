const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const app = express();
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(express.static('public'));
app.use(session({secret:'trustvault-secret', resave:false, saveUninitialized:false}));
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
async function init(){
  await pool.query(`CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY, email TEXT UNIQUE, password TEXT, role TEXT DEFAULT 'user')`);
  await pool.query(`CREATE TABLE IF NOT EXISTS documents(id SERIAL PRIMARY KEY, title TEXT, content TEXT, owner_id INT, is_private BOOLEAN DEFAULT true)`);
  await pool.query(`CREATE TABLE IF NOT EXISTS shares(id SERIAL PRIMARY KEY, doc_id INT, user_id INT, permission TEXT, UNIQUE(doc_id,user_id))`);
  await pool.query(`CREATE TABLE IF NOT EXISTS audit_logs(id SERIAL PRIMARY KEY, actor TEXT, action TEXT, doc_id INT, allowed BOOLEAN, reason TEXT, created_at TIMESTAMP DEFAULT NOW())`);
  const h = await bcrypt.hash('123456',10);
  await pool.query(`INSERT INTO users(email,password,role) VALUES('admin@test.com',$1,'admin') ON CONFLICT DO NOTHING`,[h]);
  await pool.query(`INSERT INTO users(email,password,role) VALUES('user@test.com',$1,'user') ON CONFLICT DO NOTHING`,[h]);
}
init();
async function audit(actor, action, doc_id, allowed, reason){
  await pool.query(`INSERT INTO audit_logs(actor,action,doc_id,allowed,reason) VALUES($1,$2,$3,$4,$5)`,[actor,action,doc_id,allowed,reason]);
}
function needLogin(req,res,next){ if(!req.session.user) return res.status(401).json({error:'Not logged in'}); next(); }
async function canAccess(user, doc){
  if(user.role==='admin') return {allowed:true, reason:'Admin can access all'};
  if(doc.owner_id===user.id) return {allowed:true, reason:'Owner of document'};
  const s = await pool.query(`SELECT * FROM shares WHERE doc_id=$1 AND user_id=$2`,[doc.id,user.id]);
  if(s.rows.length>0) return {allowed:true, reason:'Shared: '+s.rows[0].permission, share:s.rows[0]};
  if(!doc.is_private) return {allowed:true, reason:'Public'};
  return {allowed:false, reason:'Not owner, not admin, not shared, private'};
}
app.post('/api/register', async(req,res)=>{
  const {email,password}=req.body;
  const h=await bcrypt.hash(password,10);
  try{ const r=await pool.query(`INSERT INTO users(email,password) VALUES($1,$2) RETURNING id,email,role`,[email,h]); req.session.user=r.rows[0]; res.json(r.rows[0]); }catch(e){ res.status(400).json({error:'Email exists'}); }
});
app.post('/api/login', async(req,res)=>{
  const {email,password}=req.body;
  const r=await pool.query(`SELECT * FROM users WHERE email=$1`,[email]);
  if(!r.rows[0]) return res.status(401).json({error:'No user'});
  if(!await bcrypt.compare(password,r.rows[0].password)) return res.status(401).json({error:'Wrong password'});
  req.session.user={id:r.rows[0].id,email:r.rows[0].email,role:r.rows[0].role};
  res.json(req.session.user);
});
app.get('/api/me',(req,res)=>res.json(req.session.user||null));
app.post('/api/logout',(req,res)=>{req.session.destroy(()=>res.json({ok:true}))});
app.post('/api/upload', needLogin, async(req,res)=>{
  const {title,content,is_private}=req.body;
  const r=await pool.query(`INSERT INTO documents(title,content,owner_id,is_private) VALUES($1,$2,$3,$4) RETURNING *`,[title,content,req.session.user.id,is_private!==false]);
  await audit(req.session.user.email,'UPLOAD',r.rows[0].id,true,'Owner uploaded');
  res.json(r.rows[0]);
});
app.get('/api/documents', needLogin, async(req,res)=>{
  const r=await pool.query(`SELECT * FROM documents ORDER BY id DESC`);
  res.json(r.rows);
});
app.get('/api/view/:id', needLogin, async(req,res)=>{
  const d=await pool.query(`SELECT * FROM documents WHERE id=$1`,[req.params.id]);
  if(!d.rows[0]) return res.status(404).json({error:'Not found'});
  const c=await canAccess(req.session.user,d.rows[0]);
  await audit(req.session.user.email,'VIEW',d.rows[0].id,c.allowed,c.reason);
  if(!c.allowed) return res.status(403).json({error:'Denied: '+c.reason});
  res.json({doc:d.rows[0], reason:c.reason});
});
app.get('/api/download/:id', needLogin, async(req,res)=>{
  const d=await pool.query(`SELECT * FROM documents WHERE id=$1`,[req.params.id]);
  if(!d.rows[0]) return res.status(404).json({error:'Not found'});
  const c=await canAccess(req.session.user,d.rows[0]);
  if(!c.allowed){ await audit(req.session.user.email,'DOWNLOAD',d.rows[0].id,false,c.reason); return res.status(403).json({error:'Denied'}); }
  if(c.share && c.share.permission!=='download'){ await audit(req.session.user.email,'DOWNLOAD',d.rows[0].id,false,'View-only cannot download'); return res.status(403).json({error:'View-only, cannot download'}); }
  await audit(req.session.user.email,'DOWNLOAD',d.rows[0].id,true,c.reason);
  res.json({doc:d.rows[0], reason:c.reason});
});
app.post('/api/share', needLogin, async(req,res)=>{
  const {doc_id, email, permission}=req.body;
  const d=await pool.query(`SELECT * FROM documents WHERE id=$1`,[doc_id]);
  if(!d.rows[0]) return res.status(404).json({error:'Not found'});
  if(d.rows[0].owner_id!==req.session.user.id && req.session.user.role!=='admin'){ await audit(req.session.user.email,'SHARE',doc_id,false,'Not owner/admin'); return res.status(403).json({error:'Only owner/admin can share'}); }
  const u=await pool.query(`SELECT * FROM users WHERE email=$1`,[email]);
  if(!u.rows[0]) return res.status(404).json({error:'User not found'});
  await pool.query(`INSERT INTO shares(doc_id,user_id,permission) VALUES($1,$2,$3) ON CONFLICT (doc_id,user_id) DO UPDATE SET permission=$3`,[doc_id,u.rows[0].id,permission||'view']);
  await audit(req.session.user.email,'SHARE',doc_id,true,'Shared '+permission+' to '+email);
  res.json({ok:true});
});
app.post('/api/revoke', needLogin, async(req,res)=>{
  const {doc_id,email}=req.body;
  const d=await pool.query(`SELECT * FROM documents WHERE id=$1`,[doc_id]);
  if(!d.rows[0]) return res.status(404).json({error:'Not found'});
  if(d.rows[0].owner_id!==req.session.user.id && req.session.user.role!=='admin') return res.status(403).json({error:'Only owner/admin'});
  const u=await pool.query(`SELECT * FROM users WHERE email=$1`,[email]);
  if(!u.rows[0]) return res.status(404).json({error:'User not found'});
  await pool.query(`DELETE FROM shares WHERE doc_id=$1 AND user_id=$2`,[doc_id,u.rows[0].id]);
  await audit(req.session.user.email,'REVOKE',doc_id,true,'Revoked '+email);
  res.json({ok:true});
});
app.post('/api/delete', needLogin, async(req,res)=>{
  const {doc_id}=req.body;
  const d=await pool.query(`SELECT * FROM documents WHERE id=$1`,[doc_id]);
  if(!d.rows[0]) return res.status(404).json({error:'Not found'});
  if(d.rows[0].owner_id!==req.session.user.id && req.session.user.role!=='admin') return res.status(403).json({error:'Only owner/admin'});
  await pool.query(`DELETE FROM shares WHERE doc_id=$1`,[doc_id]);
  await pool.query(`DELETE FROM documents WHERE id=$1`,[doc_id]);
  await audit(req.session.user.email,'DELETE',doc_id,true,'Deleted');
  res.json({ok:true});
});
app.get('/api/audit', needLogin, async(req,res)=>{
  if(req.session.user.role!=='admin') return res.status(403).json({error:'Admin only'});
  const r=await pool.query(`SELECT * FROM audit_logs ORDER BY id DESC LIMIT 200`);
  res.json(r.rows);
});
const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log('Running '+PORT));
