'use client';
// Plain circle orb with label beneath (Merlin circle-orb law).
export default function StoreOrb({label,glyph,onClick,disabled,active,href}){
  const inner=(<>
    <span aria-hidden="true" style={{width:56,height:56,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,
      background:active?'#fbbf24':'#141a2e',color:active?'#000':'#ffd97a',border:'2px solid rgba(251,191,36,.65)',
      boxShadow:active?'0 0 16px rgba(251,191,36,.55)':'none',opacity:disabled?.45:1}}>{glyph}</span>
    <span style={{fontSize:11,lineHeight:1.15,textAlign:'center',maxWidth:72,color:'#e2e8f0'}}>{label}</span></>);
  const style={display:'inline-flex',flexDirection:'column',alignItems:'center',gap:4,background:'none',border:0,padding:2,cursor:disabled?'default':'pointer',textDecoration:'none'};
  if(href) return <a href={href} style={style} aria-label={label}>{inner}</a>;
  return <button type="button" onClick={onClick} disabled={disabled} style={style} aria-label={label}>{inner}</button>;
}
