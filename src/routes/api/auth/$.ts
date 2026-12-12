import { createFileRoute } from '@tanstack/react-router'
import { getSession } from '@/lib/auth'
import { getPlatformAuth } from '@/lib/platform-auth.server'
export const Route=createFileRoute('/api/auth/$')({server:{handlers:{
 GET:async({request})=>{if(!new URL(request.url).pathname.endsWith('/get-session'))return new Response(null,{status:410});try{return Response.json(await getSession(),{headers:{'Cache-Control':'no-store'}})}catch(error){console.error('Customer session resolution failed',error);return Response.json({message:'Customer access unavailable. Contact your administrator.'},{status:403,headers:{'Cache-Control':'no-store'}})}},
 POST:async({request})=>{if(!new URL(request.url).pathname.endsWith('/sign-out')||request.headers.get('origin')!==new URL(request.url).origin)return new Response(null,{status:403});return getPlatformAuth().api.signOut({headers:request.headers,asResponse:true})}
}}})
