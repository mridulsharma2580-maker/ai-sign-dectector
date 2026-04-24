import { useEffect, useRef, useState, useCallback } from 'react'
import { io } from 'socket.io-client'
import PredictionCard from '../components/PredictionCard'
import { useToast } from '../context/ToastContext'
import {
  Camera, Video, Square, Play, Pause, AlertTriangle,
  Clock, Type, Hand, Activity
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const FRAME_INTERVAL = 300 // ms between frames — faster for MediaPipe

export default function LivePage() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const socketRef = useRef(null)
  const intervalRef = useRef(null)

  const [streaming, setStreaming] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')

  // word building state
  const [currentWord, setCurrentWord] = useState('')
  const [wordHistory, setWordHistory] = useState([])
  const lastStableRef = useRef(null)
  const cooldownRef = useRef(false)

  const toast = useToast()

  const stopStream = useCallback(() => {
    clearInterval(intervalRef.current)
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop())
      videoRef.current.srcObject = null
    }
    if (socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
    }
    setStreaming(false)
    setDetecting(false)
  }, [])

  const startStream = useCallback(async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setStreaming(true)
      toast.success('Camera started!')
    } catch (err) {
      setError('Camera access denied. Please allow camera permissions.')
      toast.error('Camera access denied.')
    }
  }, [toast])

  // word-building logic from stableLabel
  const handleStableLabel = useCallback((stableLabel) => {
    if (!stableLabel || stableLabel === lastStableRef.current || cooldownRef.current) return

    // treat blank/no-sign as space separator
    if (stableLabel === 'No Hand Detected' || stableLabel === 'No Sign') {
      if (lastStableRef.current && lastStableRef.current !== 'No Sign') {
        // commit word on break
        setCurrentWord(w => {
          if (w.length > 0) {
            setWordHistory(wh => [w, ...wh].slice(0, 8))
          }
          return ''
        })
      }
      lastStableRef.current = null
      return
    }

    lastStableRef.current = stableLabel
    cooldownRef.current = true
    setCurrentWord(w => w + stableLabel)
    setTimeout(() => { cooldownRef.current = false }, 800)
  }, [])

  const startDetection = useCallback(() => {
    if (!streaming) return
    const socket = io(SOCKET_URL)
    socketRef.current = socket

    socket.on('prediction', (data) => {
      if (!data.error) {
        const pred = {
          ...data,
          label: data.label,
          confidence: data.confidence,
          source: 'live',
          createdAt: new Date()
        }
        setResult(pred)
        setHistory(h => [pred, ...h].slice(0, 6))
        handleStableLabel(data.stableLabel)
      }
    })

    intervalRef.current = setInterval(() => {
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas) return
      canvas.width = video.videoWidth || 640
      canvas.height = video.videoHeight || 480
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0)
      const frameData = canvas.toDataURL('image/jpeg', 0.8)
      socket.emit('frame', frameData)
    }, FRAME_INTERVAL)

    setDetecting(true)
    toast.info('Live detection started!')
  }, [streaming, toast, handleStableLabel])

  const stopDetection = useCallback(() => {
    clearInterval(intervalRef.current)
    if (socketRef.current) { socketRef.current.disconnect(); socketRef.current = null }
    setDetecting(false)
    toast.info('Detection paused.')
  }, [toast])

  const clearWord = useCallback(() => {
    setCurrentWord('')
    setWordHistory([])
    lastStableRef.current = null
  }, [])

  useEffect(() => () => stopStream(), [stopStream])

  return (
    <main className="min-h-screen py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold flex items-center gap-2 tracking-tight">
          <Video className="w-8 h-8 text-primary" /> Live Detection
        </h1>
        <p className="text-muted-foreground text-lg">
          Real-time MediaPipe hand landmark detection — letters are assembled into words automatically.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8">
        {/* ── Webcam feed ─────────────────────────────────────────────── */}
        <div className="space-y-6">
          <Card className={`overflow-hidden relative ${streaming ? 'border-primary shadow-md' : 'border-dashed bg-muted/10'} aspect-[4/3] flex flex-col items-center justify-center transition-colors`}>
            <video ref={videoRef} className={`w-full h-full object-cover ${!streaming ? 'hidden' : ''}`} playsInline muted />
            <canvas ref={canvasRef} className="hidden" />

            {!streaming && (
              <CardContent className="flex flex-col items-center justify-center text-center p-6 space-y-4 m-0 border-0">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <Camera className="w-8 h-8 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">Camera Off</h3>
                  <p className="text-sm text-muted-foreground mt-1">Click Start Camera to begin</p>
                </div>
              </CardContent>
            )}

            {detecting && (
              <div className="absolute top-4 right-4 flex items-center gap-2 bg-background/90 px-3 py-1.5 rounded-full shadow-lg border border-border/50 backdrop-blur-sm">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                </span>
                <span className="text-xs font-bold tracking-widest text-foreground">LIVE</span>
              </div>
            )}
          </Card>

          {error && (
            <div className="bg-destructive/15 text-destructive px-4 py-3 rounded-lg flex items-center gap-2 text-sm font-medium">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap gap-4">
            {!streaming ? (
              <Button size="lg" className="w-full sm:w-auto" onClick={startStream}>
                <Camera className="w-5 h-5 mr-2" /> Start Camera
              </Button>
            ) : (
              <>
                {!detecting ? (
                  <Button size="lg" className="flex-1 sm:flex-none" onClick={startDetection}>
                    <Play className="w-5 h-5 mr-2" /> Start Detecting
                  </Button>
                ) : (
                  <Button size="lg" variant="secondary" className="flex-1 sm:flex-none" onClick={stopDetection}>
                    <Pause className="w-5 h-5 mr-2" /> Pause Detection
                  </Button>
                )}
                <Button size="lg" variant="destructive" className="w-full sm:w-auto" onClick={stopStream}>
                  <Square className="w-5 h-5 mr-2" /> Stop Camera
                </Button>
              </>
            )}
          </div>
        </div>

        {/* ── Right panel ─────────────────────────────────────────────── */}
        <div className="space-y-6">

          {/* Current prediction */}
          {result ? (
            <PredictionCard prediction={result} />
          ) : (
            <Card className="min-h-[220px] flex items-center justify-center border-dashed bg-muted/10">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-4">
                <Video className="w-12 h-12 text-muted-foreground/30" />
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold tracking-tight">No Detection Yet</h3>
                  <p className="text-muted-foreground text-sm max-w-[250px]">
                    Start camera and enable live detection to see results here.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Word builder */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm uppercase tracking-widest text-muted-foreground font-semibold">
                <Type className="w-4 h-4" /> Word Builder
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="min-h-[56px] bg-muted/40 rounded-lg px-4 py-3 flex items-center">
                {currentWord ? (
                  <span className="text-2xl font-bold tracking-widest font-mono">
                    {currentWord}
                    <span className="animate-pulse ml-1 text-primary">|</span>
                  </span>
                ) : (
                  <span className="text-muted-foreground text-sm">
                    {detecting ? 'Spell a word using ASL hand signs...' : 'Start detection to begin spelling'}
                  </span>
                )}
              </div>
              {wordHistory.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {wordHistory.map((w, i) => (
                    <Badge key={i} variant="outline" className="font-mono text-xs">{w}</Badge>
                  ))}
                </div>
              )}
              <Button variant="outline" size="sm" className="w-full" onClick={clearWord}>
                Clear Word
              </Button>
            </CardContent>
          </Card>

          {/* Recent detections */}
          {history.length > 0 && (
            <div className="space-y-3">
              <h4 className="flex items-center gap-2 text-sm font-semibold tracking-wider uppercase text-muted-foreground">
                <Clock className="w-4 h-4" /> Recent Detections
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
                {history.map((item, i) => (
                  <Card key={i} className="bg-muted/30 border-muted">
                    <CardContent className="p-3 flex items-center justify-between">
                      <span className="font-semibold font-mono">{item.label}</span>
                      <Badge variant="secondary" className="text-xs">
                        {Math.round(item.confidence * 100)}%
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
