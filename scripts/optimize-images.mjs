import sharp from 'sharp';
const src='/mnt/user-data/uploads/';
const map={
 'Captura_de_tela_2026-11-26_135426.png':'burgundy-gold',
 'Captura_de_tela_2026-11-26_135436.png':'french-glitter',
 'Captura_de_tela_2026-11-26_135450.png':'pearl-chrome',
 'Captura_de_tela_2026-11-26_135514.png':'glitter-spiral',
 'Captura_de_tela_2026-11-26_140935.png':'caramel',
 'Captura_de_tela_2026-11-27_231508.png':'gold-leaf',
};
for(const [f,n] of Object.entries(map)){
  const img=sharp(src+f); const m=await img.metadata();
  console.log(n,m.width,m.height);
  await sharp(src+f).resize({width:1400,withoutEnlargement:true}).webp({quality:82}).toFile(`src/assets/photos/${n}.webp`);
  await sharp(src+f).resize({width:640,withoutEnlargement:true}).webp({quality:78}).toFile(`src/assets/photos/${n}-sm.webp`);
}
const m=await sharp(src+'Captura_de_tela_2026-11-27_231450.png').metadata(); console.log('dup',m.width,m.height);
