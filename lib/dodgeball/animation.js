// lib/dodgeball/animation.js — procedural dodgeball poses (pure).
// Same measured Mixamo bone conventions as lib/sports/hockey-animation.js:
// arm swing fwd = Arm.rotation.z negative; arm raise = rotation.x positive
// (hanging arm ≈ x -0.9); elbow flex = ForeArm.rotation.z positive;
// hip swing fwd = UpLeg.rotation.z negative; knee flex positive.
// No T-pose ever: idle is an athletic ready stance, arms down and bent.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(t)=>{const x=clamp(t,0,1);return x*x*(3-2*x);};
export function computeDodgePose(p={}){
  const speed=Math.max(0,p.speed||0), phase=p.phase||0, time=p.time||0;
  const action=p.action||null, u=clamp(p.actionU||0,0,1);
  const moving=speed>.4&&!p.benched;
  const swing=moving?clamp(.18+speed*.07,.18,.62):0;
  const sL=Math.sin(phase),sR=Math.sin(phase+Math.PI);
  let hipsDrop=p.benched?0:.07, spineZ=p.benched?-.02:-.16, spineX=0;
  let upL=-.22-swing*sL, upR=-.22-swing*sR;
  let kneeL=.38+(moving?.5*(.5+.5*Math.cos(phase)):0);
  let kneeR=.38+(moving?.5*(.5+.5*Math.cos(phase+Math.PI)):0);
  // Ready stance: both arms down, elbows bent, hands in front of thighs.
  let armLX=-.78,armLZ=-.38,foreL=.55,armRX=-.78,armRZ=-.38,foreR=.55;
  if(moving){armLZ=-.15-swing*.8*sR;armRZ=-.15-swing*.8*sL;foreL=.75;foreR=.75;}
  if(p.carrying&&!action){armRX=-.55;armRZ=-.7;foreR=.9;} // ball cradled up
  if(p.benched){armLX=-.92;armRX=-.92;armLZ=-.06+.03*Math.sin(time*1.3+phase);armRZ=-.06-.03*Math.sin(time*1.3+phase);foreL=.18;foreR=.18;upL=-.05;upR=-.05;kneeL=.08;kneeR=.08;}
  if(action==='throw'){
    const wind=smooth(u/.4),rel=smooth((u-.4)/.3),fol=smooth((u-.7)/.3);
    armRX=-.78+1.25*wind*(1-rel)-.5*rel-.2*fol;
    armRZ=-.38+.75*wind*(1-rel)-1.05*rel+.25*fol;
    foreR=.55+.85*wind*(1-rel)-.35*rel;
    armLX=-.78-.25*rel;armLZ=-.38+.4*rel;spineZ-=.1*wind*(1-rel)+.08*rel;hipsDrop+=.04*wind*(1-rel);
  }else if(action==='catch'||action==='block'){
    const k=Math.sin(Math.PI*u);
    armLX=-.78+.35*k;armRX=-.78+.35*k;armLZ=-.38-.75*k;armRZ=-.38-.75*k;foreL=.55-.25*k;foreR=.55-.25*k;spineZ-=.12*k;hipsDrop+=.06*k;
  }else if(action==='dodge'){
    const k=Math.sin(Math.PI*u);
    hipsDrop+=.3*k;spineX=.45*k*(p.dodgeDir||1);spineZ-=.22*k;
    armLX=-.78+.5*k;armRX=-.78+.5*k;upL-=.35*k;upR+=.2*k;kneeL+=.55*k;kneeR+=.35*k;
  }else if(action==='hit'){
    const k=Math.sin(Math.PI*u);
    spineZ+=.3*k;armLX=-.78+1.1*k;armRX=-.78+1.1*k;armLZ=-.38+.5*k;armRZ=-.38+.5*k;hipsDrop+=.12*k;
  }else if(action==='pickup'){
    const k=Math.sin(Math.PI*u);
    spineZ-=.55*k;hipsDrop+=.22*k;armRZ=-.38-.65*k;foreR=.55-.3*k;kneeL+=.4*k;kneeR+=.4*k;
  }
  const bones={
    Hips:[0,0,p.benched?-.01:-.07],Spine:[spineX,0,spineZ],Spine1:[spineX*.5,0,spineZ*.5],Spine2:[0,0,spineZ*.3],
    Neck:[0,p.benched?.15*Math.sin(time*.6+phase):0,.03],Head:[0,0,0],
    LeftUpLeg:[p.benched?.04:.09,0,upL],RightUpLeg:[p.benched?-.04:-.09,0,upR],
    LeftLeg:[0,0,kneeL],RightLeg:[0,0,kneeR],LeftFoot:[0,0,.14],RightFoot:[0,0,.14],
    LeftShoulder:[0,0,0],RightShoulder:[0,0,0],
    LeftArm:[armLX,0,armLZ],RightArm:[armRX,0,armRZ],
    LeftForeArm:[0,0,foreL],RightForeArm:[0,0,foreR],
  };
  return {bones,hipsDrop};
}
export const ACTION_DURATIONS={throw:.55,catch:.5,block:.5,dodge:.45,hit:.6,pickup:.45};
