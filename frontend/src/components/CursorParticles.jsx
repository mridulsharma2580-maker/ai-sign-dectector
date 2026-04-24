import React, { useEffect, useRef } from 'react'

const PARTICLE_COUNT = 150
const GRAVITY_RADIUS = 250 // Pixels range of mouse attraction
const GRAVITY_FORCE = 0.05
const FRICTION = 0.96
const SCATTER_FORCE = 15

export default function CursorParticles() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let animationFrameId
    
    // Resize handler
    const setSize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    setSize()
    window.addEventListener('resize', setSize)

    // Mouse Tracking
    const pointer = { x: -1000, y: -1000, isClicking: false }
    const handleMouseMove = (e) => {
      pointer.x = e.clientX
      pointer.y = e.clientY
    }
    const handleMouseDown = () => { pointer.isClicking = true }
    const handleMouseUp = () => { pointer.isClicking = false }
    const handleMouseLeave = () => { pointer.x = -1000; pointer.y = -1000 }
    
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mouseup', handleMouseUp)
    window.addEventListener('mouseleave', handleMouseLeave)

    // Particle Setup
    const particles = []
    
    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width
        this.y = Math.random() * canvas.height
        this.vx = (Math.random() - 0.5) * 1.5
        this.vy = (Math.random() - 0.5) * 1.5
        this.baseVx = this.vx
        this.baseVy = this.vy
        this.radius = Math.random() * 2 + 1
        
        // Use brand colors for particles
        const colors = ['#22d3ee', '#818cf8', '#a78bfa', '#38bdf8']
        this.color = colors[Math.floor(Math.random() * colors.length)]
      }

      update() {
        // Natural drift
        this.x += this.vx
        this.y += this.vy

        // Gravity / Scatter logic
        const dx = pointer.x - this.x
        const dy = pointer.y - this.y
        const dist = Math.sqrt(dx * dx + dy * dy)

        if (dist < GRAVITY_RADIUS) {
          const forceDirectionX = dx / dist
          const forceDirectionY = dy / dist
          
          if (pointer.isClicking) {
            // Scatter outwards rapidly
            const scatterMulti = (GRAVITY_RADIUS - dist) / GRAVITY_RADIUS
            this.vx -= forceDirectionX * SCATTER_FORCE * scatterMulti
            this.vy -= forceDirectionY * SCATTER_FORCE * scatterMulti
          } else {
            // Pull in towards cursor
            const pullMulti = (GRAVITY_RADIUS - dist) / GRAVITY_RADIUS
            this.vx += forceDirectionX * GRAVITY_FORCE * pullMulti
            this.vy += forceDirectionY * GRAVITY_FORCE * pullMulti
          }
        }

        // Apply friction so they don't accelerate infinitely
        this.vx *= FRICTION
        this.vy *= FRICTION

        // Restore natural drift when undisturbed
        this.vx += (this.baseVx - this.vx) * 0.05
        this.vy += (this.baseVy - this.vy) * 0.05

        // Screen Wrap
        if (this.x < 0) this.x = canvas.width
        if (this.x > canvas.width) this.x = 0
        if (this.y < 0) this.y = canvas.height
        if (this.y > canvas.height) this.y = 0
      }

      draw() {
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2)
        ctx.fillStyle = this.color
        ctx.globalAlpha = 0.6
        ctx.fill()
        
        // Render a connecting line to the mouse if very close
        const dx = pointer.x - this.x
        const dy = pointer.y - this.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        
        if (dist < 100) {
          ctx.beginPath()
          ctx.moveTo(this.x, this.y)
          ctx.lineTo(pointer.x, pointer.y)
          ctx.strokeStyle = this.color
          ctx.globalAlpha = 1 - (dist / 100)
          ctx.stroke()
        }
      }
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push(new Particle())
    }

    // Animation Loop
    const draw = () => {
      // Clear with trailing fade effect (for blur)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0, 0, 0, 1)' 
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'lighter'

      for (let i = 0; i < particles.length; i++) {
        particles[i].update()
        particles[i].draw()
      }

      animationFrameId = requestAnimationFrame(draw)
    }

    draw()

    // Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', setSize)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mouseup', handleMouseUp)
      window.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[-1]"
      style={{ background: 'transparent' }}
    />
  )
}
