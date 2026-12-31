(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.ProFrameCatalog=factory();
})(globalThis,function(){
  const cats=[
    {id:"classic",name:"Neve",fur:"#fffaf3",mark:"#e6ddd2",pattern:"plain",eye:"#32303a"},
    {id:"black",name:"Ônix",fur:"#343540",mark:"#24252f",pattern:"plain",eye:"#efca75"},
    {id:"gray",name:"Nuvem",fur:"#a6aab6",mark:"#737a8b",pattern:"plain",eye:"#3b435b"},
    {id:"ginger",name:"Caramelo",fur:"#e9ac68",mark:"#b87443",pattern:"tabby",eye:"#493c34"},
    {id:"silver",name:"Prata",fur:"#c8ccd5",mark:"#7b8497",pattern:"tabby",eye:"#485e62"},
    {id:"brown",name:"Canela",fur:"#b2937d",mark:"#705647",pattern:"tabby",eye:"#ede0a3"},
    {id:"calico",name:"Tricolor",fur:"#fff6e6",mark:"#d59763",pattern:"calico",eye:"#4d493e"},
    {id:"tuxedo",name:"Frajola",fur:"#383a45",mark:"#fffaf3",pattern:"tuxedo",eye:"#e2c38a"},
    {id:"siamese",name:"Siamês",fur:"#e6d2b2",mark:"#756254",pattern:"mask",eye:"#7cc4e7"},
    {id:"cream",name:"Baunilha",fur:"#f1ddbc",mark:"#c8ad87",pattern:"point",eye:"#7b987a"},
    {id:"tortoise",name:"Tartaruga",fur:"#66564e",mark:"#d6a16b",pattern:"calico",eye:"#e0bf76"},
    {id:"snowshoe",name:"Meias",fur:"#c2b5a4",mark:"#f9f2e9",pattern:"tuxedo",eye:"#668ea5"}
  ];
  const options={
    catStyle:cats.map(c=>[c.id,c.name]),
    background:[["transparent","Transparente"],["neon","Quarto neon"],["arctic","Setup azul"],["sunset","Pôr do sol"],["cozy","Quarto aconchegante"],["forest","Estúdio verde"]],
    deskStyle:[["white","Branco fosco"],["black","Preto fosco"],["oak","Madeira clara"],["walnut","Madeira escura"],["carbon","Fibra de carbono"]],
    padStyle:[["gray","Tecido cinza"],["black","Tecido preto"],["rgb","Borda RGB"],["sakura","Sakura"],["grid","Grade técnica"]],
    keyboardModel:[["tkl","TKL ABNT2 · referência"],["compact","Compacto 60% · ANSI"],["full","Completo · ABNT2"]],
    keyboardFinish:[["custom","Cores personalizadas"],["graphite","Grafite"],["ivory","Marfim"],["retro","Retrô"],["pink","Rosa claro"]]
  };
  const valid=(key,value)=>!!options[key]?.some(([id])=>id===value);
  function cleanSettings(settings,defaults) {
    if(!settings||typeof settings!=="object"||Array.isArray(settings))throw Error("Configuração inválida.");
    const limits={opacity:[.2,1],scale:[.5,2],duration:[100,600],fps:[15,60],lightIntensity:[0,1]};
    const shortcuts=["CommandOrControl+Shift+P","CommandOrControl+Shift+F9","CommandOrControl+Shift+F10","CommandOrControl+Shift+F11"];
    const cleaned={};
    for(const [key,def] of Object.entries(defaults)){
      const value=settings[key]??def;
      if(typeof value!==typeof def)throw Error(key);
      if(options[key]&&!valid(key,value))throw Error(key);
      if(key==="pauseShortcut"&&!shortcuts.includes(value))throw Error(key);
      if(typeof def==="string"&&!options[key]&&key!=="pauseShortcut"&&!/^#[0-9a-f]{6}$/i.test(value))throw Error(key);
      if(typeof def==="number"&&(!Number.isFinite(value)||!limits[key]||value<limits[key][0]||value>limits[key][1]))throw Error(key);
      cleaned[key]=value;
    }
    return cleaned;
  }
  return {cats,options,valid,cleanSettings,
    cat:id=>cats.find(c=>c.id===id)||cats[0]};
});
