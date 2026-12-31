"""Generate a silent 4:5 clip from the offline comparator. Run after npm run offline."""
import base64
import os
import re
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

CACHE = Path(".cache/space")
CACHE.mkdir(exist_ok=True, parents=True)
FPS = 30
symbol = re.search(r'"(M2 94 .+)"', Path("src/mark.ts").read_text())[1]

with sync_playwright() as runtime:
    browser = runtime.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(offline=True, reduced_motion="reduce")
    page.set_content(Path("MePuedoIndependizar.html").read_text())
    page.locator(".sl-front").click()
    page.wait_for_selector(".spaceGrid")
    page.evaluate("document.fonts.ready")
    page.evaluate("""async symbol => {
        // Read real results for every stop, including each layout change.
        const input = document.querySelector(".spaceAmount input");
        const frames = new Map(), illustrations = new Map();
        async function art(svg) {
            const node=svg.cloneNode(true);
            node.setAttribute("width","760");
            node.setAttribute("height","608");
            const code = new XMLSerializer().serializeToString(node);
            if(!illustrations.has(code)) {
                const image = new Image();
                image.src = "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(code);
                await image.decode();
                illustrations.set(code, image);
            }
            return illustrations.get(code);
        }
        for(let euros=750; euros<=1000; euros+=5) {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,String(euros));
            input.dispatchEvent(new Event('input',{bubbles:true}));
            await new Promise(resolve=>requestAnimationFrame(resolve));
            frames.set(euros,await Promise.all([...document.querySelectorAll(".spaceColumn")].map(async el=>({
                city:el.querySelector(".spacePlace span").textContent,
                size:parseInt(el.querySelector(".spaceFigure strong").textContent),
                unit:el.querySelector(".spaceFigure b").textContent,
                cost:el.querySelector(".spacePrice span b").textContent.split("/")[0],
                img:await art(el.querySelector("svg.floorArt"))
            }))));
        }
        if(frames.get(750).map(r=>r.size).join(",")!=="33,47,71" ||
           frames.get(1000).map(r=>r.size).join(",")!=="44,63,95")
            throw Error("Review references and dates before making this clip.");
        const canvas = document.createElement('canvas');
        canvas.width=1080; canvas.height=1350;
        const c = canvas.getContext("2d",{alpha:false});
        const ink="#122c43", blue="#154fcf", muted="#415c72", paper="#fffcf5";
        const ease = x => { x=Math.min(Math.max(x,0),1); return x*x*(3-2*x); };
        function text(s,x,y,size,weight=650,color=ink,align="left",spacing=-.035) {
            c.font = weight+" "+size+"px DM, sans-serif";
            c.letterSpacing=spacing*size+"px";
            c.fillStyle=color;
            c.textAlign=align;
            c.fillText(s,x,y);
        }
        function line(x,y,end,finish,color,width=2) {
            c.beginPath(); c.moveTo(x,y); c.lineTo(end,finish);
            c.strokeStyle=color; c.lineWidth=width; c.stroke();
        }
        const grid=document.createElement("canvas");
        grid.width=404;grid.height=855;
        const d=grid.getContext("2d");d.fillStyle="#eaf1f3";d.fillRect(0,0,404,855);
        d.fillStyle="#c0d0d5";
        for(let x=10;x<404;x+=18)for(let y=10;y<855;y+=18)d.fillRect(x,y,2,2);
        const mark=new Path2D(symbol);
        function logo(t) {
            c.save(); c.translate(378,375); c.scale(1.37,1.37);
            c.lineWidth=15; c.lineJoin=c.lineCap="round";
            c.strokeStyle=blue; c.setLineDash([1500]); c.lineDashOffset=1500*(1-ease(t/1.65));
            c.stroke(mark); c.restore();
            const p=ease((t-.53)/.65);
            c.globalAlpha=p;
            text("¿Me puedo independizar?",540,789-32*p,77,805,ink,"center",-.053);
            c.globalAlpha=ease((t-1.08)/.55);
            text("Compara tu zona con otras dos.",540,867,49,520,muted,"center");
            c.globalAlpha=1;
        }
        function board(t) {
            const p=ease((t-4.8)/2.05), price=750+5*Math.round(50*p);
            const prices=t>=9.9;
            const rows=frames.get(price);
            const phase=prices?ease((t-9.9)/.38):1-ease((t-9.5)/.4);
            c.save(); c.globalAlpha=phase;
            if(!prices){
                text("¿Cuántos m² puedes alquilar?",64,122,65,730);
                text((price===1000?"1.000":price)+" €",63,245,114,835,blue);
                const width=c.measureText((price===1000?"1.000":price)+" €").width;
                text("al mes",85+width,243,64,600);
                c.lineCap="round";
                line(75,308,1005,308,"#d4e0e9",12);
                const x=75+(price-450)/750*930;
                line(75,308,x,308,blue,12);
                c.beginPath();c.arc(x,308,25,0,Math.PI*2);c.fillStyle=blue;c.fill();
                c.beginPath();c.arc(x,308,9,0,Math.PI*2);c.fillStyle=paper;c.fill();
            }else{
                text("¿Y si buscas un piso de",64,139,73,735);
                text("45 m²?",61,276,121,830,blue);
                text("Alquiler estimado al mes",516,263,42,590,muted);
            }
            c.restore();
            c.drawImage(grid,64,361);
            const largest=95;
            const fixed=ease((t-9.55)/.78);
            rows.forEach((r,i)=>{
                const y=361+285*i;
                const reveal=.14+.26*i, q=ease((t-reveal)/.56);
                const size=r.size*(1-fixed)+45*fixed;
                const w=336*Math.sqrt(size/largest);
                c.save();
                c.globalAlpha=q;
                const img=prices?frames.get(750)[1].img:r.img;
                c.drawImage(img,266-w/2,y+142-w*.4+22*(1-q),w,w*.8);
                text(r.city,516,y+73,51,740);
                c.globalAlpha*=phase;
                text(prices?r.cost:r.size+" m²",512,y+182,prices?86:100,820,blue);
                c.globalAlpha=q;
                text(r.unit,516,y+242,41,540,muted);
                c.restore();
                line(64,y,1016,y,"#bfd0d4");
            });
            line(64,1216,1016,1216,"#bfd0d4");
            text("Estimación por m² según Idealista · Diciembre de 2025",64,1270,32,570,muted);
            text("Planos ilustrativos a la misma escala.",64,1312,31,510,muted);
        }
        window.frame=t=>{
            c.fillStyle=paper;c.fillRect(0,0,1080,1350);
            if(t<14.8){
                board(t);
                c.globalAlpha=ease((t-14.4)/.4);
                c.fillStyle=paper;c.fillRect(0,0,1080,1350);
                c.globalAlpha=1;
            }else logo(t-14.8);
            return canvas.toDataURL("image/jpeg",.965).split(",")[1];
        };
    }""", symbol)
    def frame(t):
        return base64.b64decode(page.evaluate("t=>frame(t)", t))

    for name, t in (("inicio", 3), ("mil", 8), ("piso", 12), ("firma", 17.9)):
        (CACHE / f"clip-{name}.jpg").write_bytes(frame(t))
    if not os.getenv("ONLY_STILLS"):
        encoder = subprocess.Popen([
            "ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-vcodec", "mjpeg",
            "-framerate", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-threads", "2",
            "-preset", "veryfast", "-crf", "16", "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-movflags", "+faststart", str(CACHE / "Metros.mp4")
        ], stdin=subprocess.PIPE)
        still = {}
        for i in range(18 * FPS):
            t = i / FPS
            for start, end in [(1.3,4.8),(6.85,9.5),(10.4,14.4),(16.6,18)]:
                if start <= t < end:
                    if start not in still:
                        still[start] = frame(start)
                    data = still[start]
                    break
            else:
                data = frame(t)
            encoder.stdin.write(data)
        encoder.stdin.close()
        assert encoder.wait() == 0
    browser.close()
