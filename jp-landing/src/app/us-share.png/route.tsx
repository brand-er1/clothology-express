import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-static";

export async function GET() {
  const asset = async (file: string) => (await readFile(path.join(process.cwd(), "public", file))).toString("base64");
  const [hero, logo] = await Promise.all([asset("og.jpg"), asset("img/logo.png")]);
  return new ImageResponse(
    <div style={{display:"flex", width:1200, height:630, background:"#faf9f6", color:"#201c1b"}}>
      {/* Keep only the product photograph from the shared overseas card. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" width={1200} height={630} src={"data:image/jpeg;base64,"+hero} style={{position:"absolute",top:0,left:0}} />
      <div style={{display:"flex", flexDirection:"column", width:640, height:630, padding:56, background:"#faf9f6"}}>
        <div style={{display:"flex",alignItems:"center",fontSize:32,fontWeight:700,letterSpacing:1}}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" width={31} height={36} src={"data:image/png;base64,"+logo} style={{marginRight:14}} /> BRAND-ER
        </div>
        <div style={{display:"flex",marginTop:96,color:"#731632",fontSize:19,letterSpacing:3}}>KOREAN APPAREL PRODUCTION</div>
        <div style={{display:"flex",fontSize:70,fontWeight:700,letterSpacing:-3,marginTop:24}}>Small batches.</div>
        <div style={{display:"flex",fontSize:70,fontWeight:700,letterSpacing:-3,color:"#731632"}}>Your own fit.</div>
        <div style={{display:"flex",marginTop:"auto",fontSize:26}}>Custom pricing consultations available</div>
      </div>
    </div>, { width:1200, height:630 }
  );
}
