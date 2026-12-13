// Both Velar masters were delivered as six cube faces. prepare-details.sh
// unwraps them to a 2:1 movie. Project a draggable camera into that movie.
window.bindPanoramas = (dialog, signal) => {
  const players = [...dialog.querySelectorAll('video')];
  for (const video of players) {
    if (!video.src.includes('/velar-vr')) continue;
    const label = video.getAttribute('aria-label');
    const panel = document.createElement('div');
    panel.className = 'panorama';
    panel.innerHTML = `<div class="view" tabindex="0" role="group" aria-label="Look around. Drag or use the arrow keys.">
      <canvas width="1152" height="648" hidden></canvas>
      <span class="subtitles"></span>
    </div>
    <div class="pano-row"><button type="button" class="start">▶ Play</button>
      <input type="range" min="0" max="1000" value="0" step="1" aria-label="Film position">
      <button type="button" data-turn="-1" aria-label="Look left">←</button>
      <button type="button" class="reset-view">Centre</button>
      <button type="button" data-turn="1" aria-label="Look right">→</button>
      <button type="button" class="cc" aria-pressed="true">CC</button>
    </div>
    <p class="hint">Drag to look around, or use the arrow keys.</p>`;
    const q = sel => panel.querySelector(sel);
    const view = q('.view'), canvas = q('canvas');
    video.before(panel);
    view.prepend(video);
    video.poster = 'media/velar-vr.jpg';
    video.controls = false;
    video.src = video.getAttribute('src').replace('assets/video/','media/details/');
    const range = q('input');
    const start = q('.start');
    const cap = q('.subtitles');
    const track = video.textTracks[0];
    const cc = q('.cc');
    cc.hidden = !track;
    if (track) {
      track.mode = 'hidden';
      const display = () => {
        cap.textContent = Array.from(track.activeCues || [], cue=>cue.text).join('\n');
      };
      track.addEventListener('cuechange',display,{signal});
      cc.onclick = () => {
        cap.hidden = !cap.hidden;
        cc.setAttribute('aria-pressed',String(!cap.hidden));
      };
    }
    let yaw = 0, pitch = 0, drag, frame, render;
    const hint = q('.hint');
    let instructions = hint.textContent;
    const fallback = () => {
      canvas.hidden = true;
      panel.classList.add('flat');
      instructions = hint.textContent = 'Pan the wide film left and right with the arrows or a drag.';
      render = () => {
        video.style.transform = 'translate(' + (-50-yaw*10) + '%, -50%)';
      };
    };
    // Browsers disallow uploading local films into a WebGL texture.
    if (location.protocol === 'file:') fallback();
    else {
      try { render = camera(canvas,video,signal); }
      catch { fallback(); }
    }
    function paint() {
      if (signal.aborted || video.readyState < 2) return;
      try { render(yaw,pitch); }
      catch { fallback(); render(); }
    }
    function look(x,y) {
      yaw += x;
      if (panel.classList.contains('flat')) yaw = Math.max(-3,Math.min(3,yaw));
      pitch = Math.max(-1.35,Math.min(1.35,pitch+y));
      paint();
    }
    view.onpointerdown = e => {
      if (!e.isPrimary) return;
      view.setPointerCapture(e.pointerId);
      drag = [e.clientX,e.clientY];
    };
    view.onpointermove = e => {
      if (!drag || !e.isPrimary) return;
      look((drag[0]-e.clientX)*3/view.clientWidth,(e.clientY-drag[1])*1.6/view.clientHeight);
      drag = [e.clientX,e.clientY];
    };
    view.onlostpointercapture = view.onpointerup = view.onpointercancel = () => { drag = null; };
    view.onkeydown = e => {
      const delta = {ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,.18],ArrowDown:[0,-.18]}[e.key];
      if (delta) {e.preventDefault();look(...delta);}
    };
    q('.reset-view').onclick = () => look(-yaw,-pitch);
    for(const button of panel.querySelectorAll('[data-turn]')) button.onclick=()=>look(Number(button.dataset.turn)*.65,0);
    function loop() {
      paint();
      if (!video.paused && !signal.aborted) frame=requestAnimationFrame(loop);
    }
    const stop = () => {cancelAnimationFrame(frame);start.textContent='▶ Play';};
    start.setAttribute('aria-label','Play ' + label);
    start.onclick = () => {
      if (video.paused) video.play().catch(error => {
        if (error.name !== 'AbortError') hint.textContent='This film couldn’t load. Try again.';
      });
      else video.pause();
    };
    video.onplay = () => {
      hint.textContent = instructions;
      start.textContent='Ⅱ Pause';
      start.setAttribute('aria-label','Pause ' + label);
      cancelAnimationFrame(frame);
      loop();
    };
    video.onpause = () => {stop();start.setAttribute('aria-label','Play ' + label);};
    video.onloadeddata = video.onseeked = paint;
    video.ontimeupdate = () => {if (video.duration) range.value = 1000 * video.currentTime/video.duration;};
    range.oninput = () => {
      if (!video.duration) {video.preload='auto';video.onloadedmetadata=()=>range.oninput();return;}
      video.currentTime=range.value*video.duration/1000;
    };
    signal.addEventListener('abort',stop,{once:true});
  }

  function camera(canvas,video,signal) {
    const gl = canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    if (!gl) throw Error('WebGL unavailable');
    const program = gl.createProgram();
    function shader(type, code) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh,code);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program, sh);
      gl.deleteShader(sh);
    }
    shader(gl.VERTEX_SHADER,`attribute vec2 point;
      varying vec2 pos;
      void main(){pos=point; gl_Position=vec4(point,0.,1.);}`);
    shader(gl.FRAGMENT_SHADER,`precision highp float;
      varying vec2 pos;
      uniform sampler2D picture;
      uniform vec2 turn;
      void main(){
        vec3 r = normalize(vec3(pos.x, pos.y*0.5625, 0.93));
        float c=cos(turn.y), s=sin(turn.y);
        r.yz = mat2(c,-s,s,c)*r.yz;
        vec2 uv=vec2(fract(0.5+(atan(r.x,r.z)+turn.x)/6.2831853),0.5-asin(clamp(r.y,-1.,1.))/3.14159265);
        gl_FragColor=texture2D(picture,uv);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer=gl.createBuffer(), texture=gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const point=gl.getAttribLocation(program,'point'), turn=gl.getUniformLocation(program,'turn');
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    signal.addEventListener('abort',()=>{
      gl.deleteBuffer(buffer);gl.deleteTexture(texture);gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },{once:true});
    let last = -1;
    return (x,y) => {
      if(gl.isContextLost()) throw Error('Context lost');
      if (last !== video.currentTime) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
        last=video.currentTime;
      }
      gl.uniform2f(turn,x,y);
      gl.drawArrays(gl.TRIANGLES,0,3);
      canvas.hidden=false;
    };
  }
};
