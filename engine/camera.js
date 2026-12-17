const video = document.createElement('video')
video.muted = video.playsInline = true
const photo = document.createElement('canvas')
let stream, devices, generation = 0, timeout, stamp

export function cameraState() {
  const track = stream?.getVideoTracks()[0]
  return track ? {camera: track.getSettings(), devices, video: [video.videoWidth, video.videoHeight],
    lastFrame: stamp} : {camera: null}
}

export function off() {
  generation++
  clearTimeout(timeout)
  stream?.getTracks().forEach(track => track.stop())
  stream = video.srcObject = null
  stamp = null
}

function watchdog() {
  clearTimeout(timeout)
  timeout = setTimeout(off, 180000)
}

export async function connect(options = {}) {
  off()
  const session = generation
  const {width, height, deviceId, advanced} = options
  const result = await navigator.mediaDevices.getUserMedia({audio:false, video:{
    width: width ? {ideal:width} : undefined, height: height ? {ideal:height} : undefined,
    deviceId: deviceId ? {exact:deviceId} : undefined, advanced
  }})
  if (session !== generation) {
    result.getTracks().forEach(track => track.stop())
    throw Error('Camera request cancelled')
  }
  stream = result
  watchdog()
  video.srcObject = stream
  await video.play()
  devices = (await navigator.mediaDevices.enumerateDevices())
    .filter(d => d.kind === 'videoinput').map(d => ({name:d.label, id:d.deviceId}))
}

export async function snapshot(wait = 550) {
  if (!stream || !video.requestVideoFrameCallback) throw Error('Open camera in a compatible browser')
  watchdog()
  const session = generation
  await new Promise(resolve => setTimeout(resolve, wait))
  const frame = await new Promise((resolve, reject) => {
    const id = video.requestVideoFrameCallback((now, meta) => {
      clearTimeout(timer)
      resolve(meta)
    })
    const timer = setTimeout(() => {
      video.cancelVideoFrameCallback(id)
      reject(Error('Camera frame timeout'))
    }, 3500)
  })
  if (session !== generation || frame.presentedFrames === stamp) throw Error('No fresh frame')
  stamp = frame.presentedFrames
  photo.width = video.videoWidth
  photo.height = video.videoHeight
  photo.getContext('2d').drawImage(video, 0, 0)
  const blob = await new Promise(resolve => photo.toBlob(resolve, 'image/png'))
  if (!blob) throw Error('PNG encoding failed')
  return blob
}
