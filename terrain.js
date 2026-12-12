// El Uvito, Medellín 2024 DEM. Every second sample of the 320 × 177 project grid,
// mapped to 8 bits between 1883.69 and 2810.54 m. Stylised colours and relief.
export function terrain(canvas,grid){
  const c=canvas.getContext('2d');
  const column=160,row=89;
  const palette=['#126570','#267f73','#44a66f','#79bf6b','#a0cf70','#d3df82','#f3dc89','#ffc476','#ff9b64','#ef7255','#ce574d'];
  function face(points,colour,stroke){
    c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath();c.fillStyle=colour;c.fill();c.strokeStyle=stroke||colour;c.lineWidth=1;c.stroke();
  }
  const z=(x,y)=>grid[y*column+x];
  const point=(x,y,h=z(x,y))=>[480+(x-79.5)*4.09-(y-44)*2.73,366+(x-79.5)*1.03+(y-44)*2.02-h*.82];
  c.clearRect(0,0,960,580);
  for(let y=0;y<row-1;y++){
    for(let x=0;x<column-1;x++){
      let a=z(x,y),b=z(x+1,y),d=z(x,y+1);
      let shade=Math.max(.58,Math.min(1.26,1+(a-b)*.04+(d-a)*.043));
      let rgb=parseInt(palette[Math.floor(a/24)].slice(1),16);
      const fill='rgb('+[rgb>>16,rgb>>8&255,rgb&255].map(n=>Math.round(n*shade))+')';
      face([point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)],fill);
      if(x%6===0||y%6===0){
        c.beginPath();c.moveTo(...point(x,y));
        if(x%6===0)c.lineTo(...point(x,y+1));
        c.moveTo(...point(x,y));
        if(y%6===0)c.lineTo(...point(x+1,y));
        c.strokeStyle='rgba(19,55,49,.24)';c.lineWidth=.85;c.stroke();
      }
    }
  }
  function edge(x,y,u,v,color){
    face([point(x,y),point(u,v),point(u,v,-12),point(x,y,-12)],color);
    for(let h=0;h<Math.min(z(x,y),z(u,v));h+=24){
      c.beginPath();c.moveTo(...point(x,y,h));c.lineTo(...point(u,v,h));
      c.strokeStyle='rgba(196,239,220,.35)';c.stroke();
    }
  }
  for(let x=0;x<159;x++)edge(x,88,x+1,88,'#1b5757');
  for(let y=0;y<88;y++)edge(159,y,159,y+1,'#103d49');
}
