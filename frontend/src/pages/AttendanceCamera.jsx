import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { Camera, Scan, Shield, CheckCircle, AlertCircle, User } from 'lucide-react'

const CONFIDENCE_THRESHOLD = 0.65

export default function AttendanceCamera() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const [cameraState, setCameraState] = useState('idle') // 'idle' | 'starting' | 'live' | 'denied'
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [subjectId, setSubjectId] = useState(1)
  const [classroomId, setClassroomId] = useState(1)
  const [sessionId, setSessionId] = useState(null)
  const [sessionError, setSessionError] = useState(false)
  const [blinkDetected, setBlinkDetected] = useState(false)
  const [headMoved, setHeadMoved] = useState(false)
  const navigate = useNavigate()

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraState('idle')
  }, [])

  const startCamera = useCallback(async () => {
    setCameraState('starting')
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraState('live')
    } catch {
      setCameraState('denied')
      setError('Camera access denied. Enable camera permissions to mark attendance.')
    }
  }, [])

  // Create a session whenever subject/classroom changes
  useEffect(() => {
    let cancelled = false
    setSessionId(null)
    setSessionError(false)
    api.post(`/attendance/sessions?subject_id=${subjectId}&classroom_id=${classroomId}`)
      .then(res => { if (!cancelled) setSessionId(res.data.session_id) })
      .catch(() => { if (!cancelled) setSessionError(true) })
    return () => { cancelled = true }
  }, [subjectId, classroomId])

  useEffect(() => stopCamera, [stopCamera])

  const captureFrame = () => {
    if (cameraState !== 'live' || !videoRef.current || !canvasRef.current) return null
    const canvas = canvasRef.current
    const video = videoRef.current
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    canvas.getContext('2d').drawImage(video, 0, 0)
    return canvas.toDataURL('image/jpeg', 0.8)
  }

  const captureAndMark = async () => {
    setError('')
    setResult(null)

    const imageBase64 = captureFrame()
    if (!imageBase64) {
      setError('No live camera frame available. Start the camera and try again.')
      return
    }
    if (!blinkDetected || !headMoved) {
      setError('Liveness check incomplete. Confirm a blink and head movement were detected before marking attendance.')
      return
    }

    setProcessing(true)
    try {
      const res = await api.post('/attendance/mark', {
        image_base64: imageBase64,
        subject_id: subjectId,
        classroom_id: classroomId,
        session_id: sessionId,
        device_info: 'webcam-browser',
        liveness_data: {
          blink_detected: blinkDetected,
          head_movement: headMoved,
        },
      })

      setResult(res.data)
      if (res.data.open_dashboard && res.data.student_id) {
        setTimeout(() => navigate(`/student/${res.data.student_id}`), 2000)
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Face recognition failed')
    } finally {
      setProcessing(false)
    }
  }

  const streaming = cameraState === 'live'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-3">
            <Camera className="w-7 h-7 text-primary-400" /> AI Face Recognition Attendance
          </h1>
          <p className="text-gray-400 text-sm mt-1">Real-time face detection with liveness verification</p>
        </div>
        <div className="flex gap-3">
          <select className="input-field w-48" value={subjectId} onChange={e => setSubjectId(+e.target.value)}>
            {[1,2,3,4,5,6,7].map(i => <option key={i} value={i}>Subject {i}</option>)}
          </select>
          <select className="input-field w-36" value={classroomId} onChange={e => setClassroomId(+e.target.value)}>
            <option value={1}>CS-101</option>
            <option value={2}>CS-201</option>
            <option value={3}>Lab-A</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card p-6">
          <div className="relative aspect-video bg-dark-900 rounded-2xl overflow-hidden border border-white/10">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
            {!streaming && (
              <div className="absolute inset-0 flex items-center justify-center bg-dark-900/80">
                <button
                  onClick={startCamera}
                  disabled={cameraState === 'starting'}
                  className="btn-primary flex items-center gap-2"
                >
                  <Camera className="w-5 h-5" />
                  {cameraState === 'starting' ? 'Starting…' : 'Start Camera'}
                </button>
              </div>
            )}
            {streaming && (
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-56 border-2 border-primary-400/60 rounded-3xl" />
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 rounded-lg px-3 py-1.5">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span className="text-xs">LIVE</span>
                </div>
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />

          <div className="flex gap-3 mt-4">
            <button
              onClick={captureAndMark}
              disabled={!streaming || processing || !sessionId}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {processing
                ? <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                : <><Scan className="w-5 h-5" /> Mark Attendance</>}
            </button>
            {streaming && <button onClick={stopCamera} className="btn-secondary">Stop</button>}
          </div>
          {sessionError && (
            <p className="text-xs text-amber-400 mt-2">Couldn't start a session for this subject/classroom. Try again.</p>
          )}
        </div>

        <div className="space-y-4">
          <div className="glass-card p-5">
            <h3 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-accent-400" /> Liveness Detection
            </h3>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={blinkDetected} onChange={e => setBlinkDetected(e.target.checked)} className="rounded" />
                Blink Detected
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={headMoved} onChange={e => setHeadMoved(e.target.checked)} className="rounded" />
                Head Movement
              </label>
              <p className="text-xs text-gray-500 mt-2">
                Anti-spoofing is verified server-side against the submitted frame.
              </p>
            </div>
          </div>

          {result && (
            <div className="glass-card p-5 border-emerald-500/30 bg-emerald-500/5">
              <div className="flex items-center gap-2 text-success mb-3">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">{result.message}</span>
              </div>
              {result.record && (
                <div className="space-y-1 text-sm">
                  <p className="flex items-center gap-2"><User className="w-4 h-4" /> {result.record.student_name}</p>
                  <p>Confidence: {(result.record.confidence_score * 100).toFixed(1)}%</p>
                  <p>Subject: {result.record.subject}</p>
                  {result.open_dashboard && (
                    <p className="text-xs text-accent-400 mt-2">Opening student dashboard...</p>
                  )}
                </div>
              )}
              {result.duplicate && <p className="text-amber-400 text-sm">Already marked for this lecture</p>}
            </div>
          )}

          {error && (
            <div className="glass-card p-5 border-red-500/30 bg-red-500/5">
              <div className="flex items-center gap-2 text-danger">
                <AlertCircle className="w-5 h-5" />
                <span className="text-sm">{error}</span>
              </div>
            </div>
          )}

          <div className="glass-card p-5">
            <h3 className="font-semibold text-sm mb-2">System Info</h3>
            <div className="text-xs text-gray-400 space-y-1">
              <p>Threshold: {(CONFIDENCE_THRESHOLD * 100).toFixed(0)}% confidence</p>
              <p>Session: {sessionId ? `#${sessionId}` : '...'}</p>
              <p>Duplicate prevention: Active</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}