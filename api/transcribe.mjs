/* Authenticated, non-persistent voice transcription for Scripture practice. */
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function POST(request){
  const key=process.env.OPENAI_API_KEY,supabaseUrl=process.env.KNOWN_SUPABASE_URL,publishableKey=process.env.KNOWN_SUPABASE_PUBLISHABLE_KEY;
  if(!key||!supabaseUrl||!publishableKey)return json({error:'Voice practice is not configured. Set OPENAI_API_KEY and the KNOWN Supabase environment variables in Vercel, then redeploy.'},503);
  const authorization=request.headers.get('authorization')||'';
  if(!/^Bearer [A-Za-z0-9._~+\/-]+$/.test(authorization))return json({error:'Sign in to KNOWN Daily first.'},401);
  try{
    const authUrl=new URL('/auth/v1/user',supabaseUrl);if(authUrl.protocol!=='https:')return json({error:'Invalid Supabase URL configuration.'},503);
    const auth=await fetch(authUrl,{headers:{authorization,apikey:publishableKey},signal:AbortSignal.timeout(7000)});
    if(!auth.ok)return json({error:'Your KNOWN Daily session expired. Please sign in again.'},401);
    const identity=await auth.json();if(!identity?.id)return json({error:'No authorized user session.'},401);
    const form=await request.formData(),file=form.get('file');
    if(!file||typeof file.arrayBuffer!=='function'||!/^audio\/(webm|mp4|ogg|mpeg|wav|x-wav|mp3|m4a)/i.test(file.type||''))return json({error:'Choose a supported audio recording.'},400);
    if(file.size<1||file.size>4_000_000)return json({error:'Record a shorter passage (maximum recording size is 4 MB).'},413);
    const body=new FormData();body.append('file',file,file.name||'recitation.webm');body.append('model','gpt-transcribe');body.append('language','en');body.append('prompt','Transcribe the spoken words exactly as heard. Do not complete, correct, or paraphrase the Scripture recitation. Preserve omissions, substitutions, and repetitions.');
    const upstream=await fetch('https://api.openai.com/v1/audio/transcriptions',{method:'POST',headers:{authorization:`Bearer ${key}`},body,signal:AbortSignal.timeout(60000)}),result=await upstream.json().catch(()=>({}));
    if(!upstream.ok)return json({error:upstream.status===401?'OpenAI rejected the server key. Check OPENAI_API_KEY in Vercel.':upstream.status===429?'Voice transcription is busy or has reached its usage limit. Try again shortly.':'OpenAI could not transcribe that recording. Try again in a quiet place.'},upstream.status===429?429:502);
    const text=String(result.text||'').trim();return text?json({text:text.slice(0,12000)}):json({error:'No speech was detected. Try again closer to your microphone.'},422);
  }catch(err){return json({error:err?.name==='TimeoutError'?'Voice transcription took too long. Please try again.':'Unable to transcribe this recording. Check your connection and Vercel logs.'},502);}
}
