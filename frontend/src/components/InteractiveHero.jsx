import { useEffect, useRef, useState } from 'react'
import { Camera, Image as ImageIcon, Hand, Code, BrainCircuit, Type, FileUp, Sparkles } from 'lucide-react'

// Shared Card Component that tracks mouse for the glowing border effect
const GlowingCard = ({ children, className }) => {
  const cardRef = useRef(null)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [isHovering, setIsHovering] = useState(false)
  const [transform, setTransform] = useState('')

  const handleMouseMove = (e) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setMousePosition({ x, y })

    // Calculate 3D tilt: max 8 degrees rotation
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const rotateX = ((y - centerY) / centerY) * -8
    const rotateY = ((x - centerX) / centerX) * 8

    setTransform(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`)
  }

  const handleMouseLeave = () => {
    setIsHovering(false)
    setTransform(`perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`)
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={handleMouseLeave}
      style={{ transform, transition: isHovering ? 'transform 0.1s ease-out' : 'transform 0.5s ease-out' }}
      className={`relative rounded-xl border border-border/40 bg-zinc-950/20 backdrop-blur-md overflow-hidden shadow-2xl ${className}`}
    >
      {/* Background glow base */}
      <div className="absolute inset-0 bg-gradient-to-br from-zinc-900/50 to-zinc-950/80 z-0" />
      
      {/* The glowing mouse tracker */}
      <div
        className="pointer-events-none absolute -inset-px rounded-xl opacity-0 transition duration-300 z-10"
        style={{
          opacity: isHovering ? 1 : 0,
          background: `radial-gradient(400px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(34, 211, 238, 0.15), transparent 40%)`,
        }}
      />
      {/* The glowing border tracker */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl transition duration-300 z-20"
        style={{
          opacity: isHovering ? 1 : 0,
          background: `radial-gradient(150px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(34, 211, 238, 0.8), transparent 40%)`,
          WebkitMask: `linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)`,
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          padding: '1px', // Border width
        }}
      />

      <div className="relative z-30 h-full flex flex-col p-5">
        {children}
      </div>
    </div>
  )
}

export default function InteractiveHero({ children }) {
  const [activeNode, setActiveNode] = useState(null)

  const pipeline = [
    {
      id: 'input',
      title: 'Input Source',
      icon: Camera,
      subpoints: ['Live Webcam Feed', 'Static Image Upload'],
      color: 'text-cyan-400'
    },
    {
      id: 'extract',
      title: 'MediaPipe Landmarker',
      icon: Hand,
      subpoints: ['21 Hand Coordinates', 'Sub-millisecond latency'],
      color: 'text-emerald-400'
    },
    {
      id: 'decision',
      title: 'Hybrid ML Engine',
      icon: BrainCircuit,
      subpoints: ['Geometric Rule Engine', 'XGBoost Fallback'],
      color: 'text-violet-400'
    },
    {
      id: 'output',
      title: 'Live Transcription',
      icon: Type,
      subpoints: ['Time-series Stabilisation', 'Fluid Word Building'],
      color: 'text-amber-400'
    }
  ]

  return (
    <div className="w-full max-w-6xl mx-auto py-24 select-none relative">
      {/* Absolute Background Ambient Glows */}
      <div className="absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-violet-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="flex flex-col items-center text-center space-y-6 relative z-10 mb-20 px-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/50 bg-background/50 backdrop-blur-sm text-sm font-medium animate-in fade-in slide-in-from-bottom-3 duration-700">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>V1.0 Architecture Live</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
          Translate Sign Language
          <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400">
            {' '}At The Edge.
          </span>
        </h1>
        <p className="max-w-[700px] text-lg text-muted-foreground mt-4 leading-relaxed">
          Experience sub-millisecond sign language transcription via MediaPipe and XGBoost.
          Hover over the architecture below to see how pixels become meaning.
        </p>

        {/* Action Buttons Rendered Here (passed from HomePage) */}
        {children && (
          <div className="pt-6 w-full flex justify-center">
            {children}
          </div>
        )}
      </div>

      {/* Interactive Pipeline Diagram */}
      <div className="relative mt-8 px-4">
        {/* Animated Dashed Connection Line (Desktop only) */}
        <div className="hidden lg:block absolute top-[110px] left-[10%] right-[10%] h-[2px] opacity-20 z-0">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary to-transparent" />
          <svg width="100%" height="100%" className="absolute inset-0 animate-[dash_20s_linear_infinite]">
            <line x1="0" y1="1" x2="100%" y2="1" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" />
          </svg>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
          {pipeline.map((node, index) => {
            const Icon = node.icon
            const isActive = activeNode === node.id || activeNode === null
            
            return (
              <div 
                key={node.id}
                className={`transition-all duration-500 ease-out ${isActive ? 'opacity-100 scale-100 translateY-0' : 'opacity-40 scale-[0.98]'}`}
                onMouseEnter={() => setActiveNode(node.id)}
                onMouseLeave={() => setActiveNode(null)}
              >
                <GlowingCard className="h-full flex flex-col group cursor-default">
                  {/* Phase Indicator */}
                  <div className="flex items-center justify-between mb-8">
                    <div className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-xs font-semibold text-muted-foreground tracking-wider uppercase">
                      Phase {index + 1}
                    </div>
                    {isActive && activeNode === node.id && (
                      <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping absolute right-6 top-6" />
                    )}
                  </div>

                  {/* Icon & Title */}
                  <div className="flex-1 space-y-4">
                    <div className={`w-14 h-14 rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center transition-transform duration-300 ${activeNode === node.id ? 'scale-110 shadow-[0_0_30px_-5px_rgba(34,211,238,0.3)]' : ''}`}>
                      <Icon className={`w-7 h-7 ${node.color}`} />
                    </div>
                    <h3 className="text-xl font-bold text-foreground/90">{node.title}</h3>
                    
                    {/* Subpoints */}
                    <div className="space-y-2.5 pt-2">
                      {node.subpoints.map((point, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground group-hover:text-foreground/80 transition-colors">
                          <div className="w-1 h-1 rounded-full bg-white/30" />
                          <span>{point}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </GlowingCard>
              </div>
            )
          })}
        </div>
      </div>

    </div>
  )
}
