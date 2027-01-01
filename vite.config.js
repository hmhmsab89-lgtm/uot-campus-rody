import {defineConfig} from 'vite'
import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync} from 'node:fs'

// Keep an ordinary dist/ for hosting, plus an offline copy for double-click play.
export default defineConfig({
  base:'./',
  server:{port:23390},
  build:{assetsInlineLimit:200000,chunkSizeWarningLimit:1200},
  plugins:[{
    name:'campus-offline',apply:'build',
    closeBundle(){
      const inline=p=>readFileSync('dist/'+p,'utf8')
      const licenses=['three','@fontsource/vazirmatn','@fontsource/barlow-condensed'].map(p=>
        readFileSync('node_modules/'+p+'/LICENSE','utf8')).join('\n')
      const html=inline('index.html')
          .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/,(_,p)=>
            '<script type="module">'+inline(p).replaceAll('</script','<\\/script')+'</script>')
          .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/,(_,p)=>'<style>'+inline(p)+'</style>')
      if(html.includes('="./assets/'))throw new Error('Non-embedded content')
      const offline=html+'\n<!--\n'+licenses+'\n-->\n'
      writeFileSync('UOT-Campus.html',offline)
      mkdirSync('docs',{recursive:true})
      writeFileSync('docs/index.html',offline)
      writeFileSync('docs/.nojekyll','')
      if(existsSync('public/multiplayer-config.json'))cpSync('public/multiplayer-config.json','docs/multiplayer-config.json')
      if(existsSync('public/smart-screen'))cpSync('public/smart-screen','docs/smart-screen',{recursive:true})
      if(existsSync('public/phone-handouts'))cpSync('public/phone-handouts','docs/phone-handouts',{recursive:true})
      if(existsSync('public/rody-tracks/manifest.json'))cpSync('public/rody-tracks','docs/rody-tracks',{recursive:true})
    }
  }]
})
