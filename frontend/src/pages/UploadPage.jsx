import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { detectAPI } from '../services/api'
import { useToast } from '../context/ToastContext'
import PredictionCard from '../components/PredictionCard'
import { Upload, X, Search, Image as ImageIcon, Handshake } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function UploadPage() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef()
  const toast = useToast()

  const handleFile = useCallback((f) => {
    if (!f || !f.type.startsWith('image/')) {
      toast.error('Please select a valid image file.')
      return
    }
    setFile(f)
    setResult(null)
    const reader = new FileReader()
    reader.onload = (e) => setPreview(e.target.result)
    reader.readAsDataURL(f)
  }, [toast])

  const onFileChange = (e) => handleFile(e.target.files[0])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }, [handleFile])

  const onDragOver = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)

  const handleDetect = async () => {
    if (!file) { toast.error('Please upload an image first.'); return }
    setLoading(true)
    try {
      const data = await detectAPI.detectImage(file)
      setResult(data.prediction)
      toast.success(`Detected: ${data.prediction.label} (${Math.round(data.prediction.confidence * 100)}%)`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Detection failed. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setPreview(null)
    setResult(null)
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <main className="min-h-screen py-8 px-4 md:px-8 max-w-7xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold flex items-center gap-2 tracking-tight">
          <Upload className="w-8 h-8 text-primary" /> Image Detection
        </h1>
        <p className="text-muted-foreground text-lg">Upload a hand sign photo and let our AI identify the gesture instantly.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* ── Left: Upload panel ─────────────────────────────────────── */}
        <div className="space-y-6">
          <div
            className={`border-2 border-dashed rounded-xl transition-all duration-200 ease-in-out cursor-pointer overflow-hidden relative ${
              dragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
            } ${preview ? 'aspect-auto' : 'aspect-[4/3] flex items-center justify-center'}`}
            onClick={() => fileInput.current?.click()}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && fileInput.current?.click()}
          >
            {preview ? (
              <img src={preview} alt="Preview" className="w-full object-contain max-h-[60vh]" />
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <ImageIcon className="w-8 h-8 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-lg font-medium">Drop your image here</p>
                  <p className="text-sm text-muted-foreground mt-1">or click to browse — JPG, PNG, WebP up to 10MB</p>
                </div>
              </div>
            )}
          </div>

          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            onChange={onFileChange}
            className="hidden"
          />

          <div className="flex gap-4">
            {preview && (
              <Button variant="outline" size="lg" onClick={handleReset} className="w-24">
                <X className="w-4 h-4 mr-2" /> Clear
              </Button>
            )}
            <Button
              size="lg"
              onClick={handleDetect}
              disabled={!file || loading}
              className="flex-1 text-md"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Analyzing...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Search className="w-5 h-5" />
                  Detect Sign
                </div>
              )}
            </Button>
          </div>

          {file && (
            <div className="flex items-center justify-between text-sm text-muted-foreground bg-muted/40 p-3 rounded-lg border">
              <span className="truncate flex-1 max-w-[80%] font-medium">{file.name}</span>
              <span>{(file.size / 1024).toFixed(1)} KB</span>
            </div>
          )}
        </div>

        {/* ── Right: Result ──────────────────────────────────────────── */}
        <div>
          {result ? (
            <PredictionCard prediction={result} />
          ) : (
            <Card className="h-full min-h-[400px] flex items-center justify-center border-dashed bg-muted/10">
              <CardContent className="flex flex-col items-center text-center p-6 space-y-4">
                <Handshake className="w-16 h-16 text-muted-foreground/30" />
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold tracking-tight">Results Appear Here</h3>
                  <p className="text-muted-foreground text-sm max-w-[280px]">
                    Upload an image and click <strong>Detect Sign</strong> to see the AI prediction.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </main>
  )
}
