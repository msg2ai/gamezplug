function game(ctx) {
  var p=ctx.kit.shape, gold="#ffde52", pink="#ff66bc", blue="#59efff", white="#ffffff", navy="#081332";
  function spawn(s,l,x,rand){
    var v=rand();
    s.ducks.push({x:x,y:100+l*120,l:l,k:v<.13?3:v<.42?0:v<.71?1:2,phase:rand()*6.28});
  }
  function start(rand){
    var s={score:0,over:false,time:30,t:0,queen:300+Math.floor(rand()*960),ducks:[],fx:[],run:0,hits:0,shots:0,best:0,x:200,y:220,aim:false,status:"Tap ducks • Avoid red • Five hits +50"};
    for(var l=0;l<3;l++)for(var i=0;i<3;i++)spawn(s,l,48+147*i+l*6,rand);
    return s;
  }
  function fire(s,x,y){
    var d=null,index=-1;
    for(var i=s.ducks.length-1;i>=0;i--){
      var a=s.ducks[i],dy=y-a.y;
      if(a.k===4)dy=Math.min(0,dy+30)+Math.max(0,dy);
      if((a.x-x)*(a.x-x)+dy*dy<(a.k===4?46*46:40*40)){d=a;index=i;break;}
    }
    s.shots++;
    var n=0,b=0;
    if(d)s.ducks.splice(index,1);
    if(!d||d.k===3){s.run=0;n=d?-25:0;}
    else{
      s.hits++;s.run++;s.best=Math.max(s.best,s.run);
      if(s.run%5===0)b=50;
      n=d.k===4?100:(d.k+1)*(s.t>=1500?20:10);
    }
    ctx.kit.sfx(s,b?"power":n===100?"win":n>0?"blip":n<0?"hit":"tick");
    s.score=Math.max(0,s.score+n+b);
    s.fx.push({x:Math.max(54,Math.min(346,x)),y:Math.max(75,y),life:36,n:n,b:b});
  }
  function step(s,i,rand){
    if(s.over)return s;
    if(i.left||i.right||i.up||i.down||i.hit.a)s.aim=true;
    s.x=Math.max(8,Math.min(392,s.x+5*((i.right?1:0)-(i.left?1:0))));
    s.y=Math.max(28,Math.min(386,s.y+5*((i.down?1:0)-(i.up?1:0))));
    if(i.pointer.hit){s.aim=false;fire(s,i.pointer.x,i.pointer.y);}
    else if(i.hit.a)fire(s,s.x,s.y);
    s.t++;s.time=Math.ceil((1800-s.t)/60);
    s.fx=s.fx.filter(function(f){f.life--;return f.life>0;});
    var speed=1.43+s.t*.00063;
    for(var j=0;j<s.ducks.length;j++){
      var d=s.ducks[j];
      if(d.k===4){d.x=30+(s.t-s.queen)*340/210;d.y=164+9*Math.sin(s.t*.065);}
      else {d.x+=(d.l===1?-1:1)*speed;d.y=100+d.l*120+(4+s.t*.005)*Math.sin(d.phase+s.t*.055);}
    }
    s.ducks=s.ducks.filter(function(a){return a.k===4?s.t-s.queen<210:a.x>-46&&a.x<446;});
    s.dist=(s.dist||0)+speed;
    if(s.dist>=147){s.dist-=147;for(var l=0;l<3;l++)spawn(s,l,l===1?446: -46,rand);}
    if(s.t===s.queen){ctx.kit.sfx(s,"power");s.ducks.push({k:4,x:30,y:164});}
    s.status=(s.t>=1500?"2x frenzy":"Streak "+s.run)+"  •  "+s.hits+" hits";
    if(s.t===1500)ctx.kit.sfx(s,"coin");
    if(s.t>=1800){s.over=true;s.status=(s.score>=750?"Gold":s.score>=500?"Silver":s.score>=250?"Bronze":"Done")+" • Best streak "+s.best+" • "+s.hits+" hits";}
    return s;
  }
  function draw(s){
    var a=[p.rect(0,0,400,400,navy),p.image("fair",0,0,400,400,.62)];
    for(var l=0;l<3;l++){
      var y=130+l*120;
      a.push(p.grad(0,y,400,30,"#134983",navy),p.rect(0,y,400,2,l===1?pink:blue));
      for(var i=0;i<10;i++)a.push(p.rect((i*43+s.t*.34)%430-20,y+7+i%3*4,13,1,"#5595ce"));
    }
    a.push(p.rect(90,5,220,26,navy,13),p.text(200,18,s.t>=1500?"2× FRENZY   •   "+s.run+" IN A ROW":"STREAK   "+s.run+"     •     "+(5-s.run%5)+" TO +50",s.t>=1500?gold:white,13));
    for(var j=0;j<s.ducks.length;j++){
      var d=s.ducks[j],z=d.k===4?.76:.62;
      if(d.k===4)for(var h=1;h<10;h++)a.push(p.circle(d.x-h*8,d.y+7*Math.sin(h+s.t*.1),4-h*.33,gold));
      a.push(p.image((d.l===1?"back":"duck")+d.k,d.x-80*z,d.y-108*z,160*z,166*z));
    }
    if(s.aim)for(var k=0;k<4;k++){
      var x=Math.cos(k*1.571),u=Math.sin(k*1.571);
      a.push(p.line(s.x+x*6,s.y+u*6,s.x+x*18,s.y+u*18,navy,6),p.line(s.x+x*6,s.y+u*6,s.x+x*18,s.y+u*18,white,3));
    }
    for(var f=0;f<s.fx.length;f++){
      var e=s.fx[f],t=e.y-54+e.life;
      a.push(p.rect(e.x-48,t-12,96,24,navy,12),p.text(e.x,t,e.n>0?"+"+e.n+(e.b?" +50":""):e.n<0?"−25":"Miss",e.n>0?gold:pink,16));
    }
    return a;
  }
  return {width:400,height:400,pointer:true,controls:["left","up","down","right","a"],action:"Pop",help:"Tap ducks or aim with arrows and press Space. Avoid red!",start:start,step:step,draw:draw};
}
