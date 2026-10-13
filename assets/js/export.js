export function exportCanvasImage(app) {
  const tempSelected = app.state.selectedLayerId;
  app.state.selectedLayerId = null;

  setTimeout(() => {
    const dataURL = app.canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.download = `thedailycultureclub-${Date.now()}.png`;
    link.href = dataURL;
    link.click();
    app.state.selectedLayerId = tempSelected;
  }, 50);
}

export function exportCanvasVideo(app) {
  const banner = document.getElementById('recordingBanner');
  const timerEl = document.getElementById('recTimer');

  banner.classList.remove('hidden');
  app.recordedChunks = [];
  const tempSelected = app.state.selectedLayerId;
  app.state.selectedLayerId = null;

  const stream = app.canvas.captureStream(30);
  app.mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });

  app.mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) app.recordedChunks.push(e.data);
  };

  app.mediaRecorder.onstop = () => {
    banner.classList.add('hidden');
    app.state.selectedLayerId = tempSelected;
    const blob = new Blob(app.recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thedailycultureclub-reel-${Date.now()}.webm`;
    a.click();
  };

  app.mediaRecorder.start();
  let seconds = 0;
  const interval = setInterval(() => {
    seconds += 1;
    timerEl.innerText = `${seconds}s`;
    if (seconds >= 6) {
      clearInterval(interval);
      app.mediaRecorder.stop();
    }
  }, 1000);
}
