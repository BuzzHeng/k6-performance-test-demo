// tests/crud.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { buildOptionsFromProfile, currentProfile } from '../utils/options.js';
import { generateSummary } from '../utils/summary.js';

export const options = buildOptionsFromProfile({
  staticTags: {
    suite: 'demo',
    service: 'jsonplaceholder',
    workload: 'crud',
    // test_name defaults to 'crud_api' (override with TEST_NAME if you want)
  },
});

// helpers
const BASE_URL   = __ENV.BASE_URL   || 'https://jsonplaceholder.typicode.com';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';
const PACE_MS    = Number(__ENV.PACE_MS || 500);
function json(x){ return JSON.stringify(x); }
function pace(){ sleep(PACE_MS / 1000); }
function rand(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }
function authHeaders(){
  const h = { 'Content-Type': 'application/json' };
  if (AUTH_TOKEN) h.Authorization = `Bearer ${AUTH_TOKEN}`;
  return h;
}

// CRUD ops (status-only → stable for demo)
function getList(){
  const r = http.get(`${BASE_URL}/posts`);
  check(r, { 'GET list 200': (x)=>x.status===200 });
  return r;
}
function getOne(id){
  const r = http.get(`${BASE_URL}/posts/${id}`);
  check(r, { 'GET one 200': (x)=>x.status===200 });
  return r;
}
function createPost(payload){
  const r = http.post(`${BASE_URL}/posts`, json(payload), { headers: authHeaders() });
  check(r, { 'POST 201': (x)=>x.status===201 });
  return r;
}
function updatePut(id,payload){
  const r = http.put(`${BASE_URL}/posts/${id}`, json(payload), { headers: authHeaders() });
  check(r, { 'PUT 200': (x)=>x.status===200 });
  return r;
}
function updatePatch(id,patch){
  const r = http.patch(`${BASE_URL}/posts/${id}`, json(patch), { headers: authHeaders() });
  check(r, { 'PATCH 200': (x)=>x.status===200 });
  return r;
}
function deletePost(id){
  const r = http.del(`${BASE_URL}/posts/${id}`, null, { headers: authHeaders() });
  check(r, { 'DELETE 200/204': (x)=>x.status===200 || x.status===204 });
  return r;
}

// scenario flow
export default function(){
  getList();                pace();
  const id = rand(1,10);
  getOne(id);               pace();
  createPost({ title:'k6 demo', body:'hello', userId:1 }); pace();
  updatePut(1, { id:1, title:'k6 put', body:'updated', userId:1 }); pace();
  updatePatch(1, { title:'k6 patch' }); pace();
  deletePost(1);            pace();
}

// filename: <test>-<profile>-<timestamp>.* (handled in summary.js)
export function handleSummary(data){
  const profile = currentProfile();
  const baseTest = (__ENV.TEST_NAME || 'crud_api').replace(/_api$/, ''); // "crud"
  const name = `${baseTest}-${profile}`; // "crud-smoke"
  return generateSummary(name, data);
}
