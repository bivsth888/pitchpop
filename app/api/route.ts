import {env} from 'cloudflare:workers'
import {play} from './engine.js'

const pagesOrigin='https://bivsth888.github.io'
function headersFor(req:Request){
 const headers=new Headers({'Cache-Control':'no-store','Vary':'Origin'})
 if(req.headers.get('origin')===pagesOrigin){
  headers.set('Access-Control-Allow-Origin',pagesOrigin)
  headers.set('Access-Control-Allow-Methods','POST, OPTIONS')
  headers.set('Access-Control-Allow-Headers','Content-Type')
 }
 return headers
}
export function OPTIONS(req:Request){
 return new Response(null,{status:204,headers:headersFor(req)})
}
export async function POST(req:Request){
 const headers=headersFor(req)
 try{
  const body=await req.json()
  return Response.json(await play(env.DB,body),{headers})
 }catch(e){
  return Response.json({error:typeof e==='string'?e:'Connection interrupted. Try again.'},{headers})
 }
}
