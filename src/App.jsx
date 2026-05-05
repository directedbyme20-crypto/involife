import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, useGLTF } from '@react-three/drei'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as THREE from 'three'
import { useEffect, useMemo, useRef, useState } from 'react'

gsap.registerPlugin(ScrollTrigger)

function BottleModel({ sceneStateRef, mouseRef, onLoaded }) {
  const groupRef = useRef(null)
  const gltf = useGLTF('/models/involife-bottle.glb')

  const model = useMemo(() => {
    const clone = gltf.scene.clone()
    clone.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(clone)
    if (!box.isEmpty()) {
      const midX = (box.min.x + box.max.x) / 2
      const midZ = (box.min.z + box.max.z) / 2
      clone.position.set(-midX, -box.min.y, -midZ)
    }
    return clone
  }, [gltf.scene])

  useEffect(() => {
    if (gltf?.scene) onLoaded()
  }, [gltf, onLoaded])

  useFrame((_, delta) => {
    if (!groupRef.current) return
    const state = sceneStateRef.current
    const mx = mouseRef.current.x
    const my = mouseRef.current.y

    const targetPosX = state.x + mx * 0.26
    const targetPosY = state.y + my * 0.14
    const targetPosZ = state.z + my * 0.03

    // Pivot is at bottle base — pitch reads as neck leaning back while base stays grounded.
    // Cursor high (positive my): top tilts backward from camera (+X here), mouth tracks upward.
    const targetRotX = -0.04 - my * 0.36
    const targetRotZ = mx * -0.04

    groupRef.current.position.x = THREE.MathUtils.damp(
      groupRef.current.position.x,
      targetPosX,
      3.4,
      delta,
    )
    groupRef.current.position.y = THREE.MathUtils.damp(
      groupRef.current.position.y,
      targetPosY,
      3.4,
      delta,
    )
    groupRef.current.position.z = THREE.MathUtils.damp(
      groupRef.current.position.z,
      targetPosZ,
      3.4,
      delta,
    )

    groupRef.current.rotation.x = THREE.MathUtils.damp(
      groupRef.current.rotation.x,
      targetRotX,
      3.2,
      delta,
    )
    groupRef.current.rotation.y = THREE.MathUtils.damp(
      groupRef.current.rotation.y,
      state.spin + mx * 0.2,
      3.2,
      delta,
    )
    groupRef.current.rotation.z = THREE.MathUtils.damp(
      groupRef.current.rotation.z,
      targetRotZ,
      3.1,
      delta,
    )

    const scale = Math.max(0.001, state.scale)
    groupRef.current.scale.x = THREE.MathUtils.damp(
      groupRef.current.scale.x,
      scale,
      3.5,
      delta,
    )
    groupRef.current.scale.y = THREE.MathUtils.damp(
      groupRef.current.scale.y,
      scale,
      3.5,
      delta,
    )
    groupRef.current.scale.z = THREE.MathUtils.damp(
      groupRef.current.scale.z,
      scale,
      3.5,
      delta,
    )
  })

  return (
    <Float floatIntensity={0.14} rotationIntensity={0.02} speed={1.15}>
      <group ref={groupRef}>
        <primitive object={model} />
      </group>
    </Float>
  )
}

function App() {
  const containerRef = useRef(null)
  const loaderLogoRef = useRef(null)
  const contactFormRef = useRef(null)
  const sceneStateRef = useRef({
    x: 0,
    y: -1.7,
    z: 0,
    spin: 0,
    scale: 1.6,
  })
  const mouseRef = useRef({ x: 0, y: 0 })
  const [isModelLoaded, setIsModelLoaded] = useState(false)
  const [showLoader, setShowLoader] = useState(true)
  const [contactStatus, setContactStatus] = useState({ type: '', message: '' })

  const sections = ['home', 'minerals', 'why', 'contact']

  const handleBoxMove = (event) => {
    const el = event.currentTarget
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height

    const tiltY = (px - 0.5) * 5
    const tiltX = (0.5 - py) * 5

    const dist = Math.hypot(px - 0.5, py - 0.5)
    const distNorm = Math.min(1, dist / 0.70710678)
    const zoomBoost = 1 + distNorm * 0.055

    el.style.setProperty('--tiltX', `${tiltX.toFixed(2)}deg`)
    el.style.setProperty('--tiltY', `${tiltY.toFixed(2)}deg`)
    el.style.setProperty('--zoomBoost', zoomBoost.toFixed(4))
  }

  const resetBoxMove = (event) => {
    const el = event.currentTarget
    el.style.setProperty('--tiltX', '0deg')
    el.style.setProperty('--tiltY', '0deg')
    el.style.setProperty('--zoomBoost', '1')
  }

  const handleContactSubmit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)

    setContactStatus({ type: 'loading', message: 'Sending your message...' })

    try {
      const response = await fetch('https://formsubmit.co/ajax/directedbyme20@gmail.com', {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      })

      const result = await response.json()
      if (!response.ok || result?.success === 'false') {
        throw new Error(result?.message || 'Failed to send message.')
      }

      setContactStatus({ type: 'success', message: 'Message sent successfully.' })
      contactFormRef.current?.reset()
    } catch (error) {
      setContactStatus({
        type: 'error',
        message: 'Could not send right now. Please try again in a moment.',
      })
    }
  }

  useEffect(() => {
    const lenis = new Lenis({
      smoothWheel: true,
      lerp: 0.08,
    })

    lenis.on('scroll', ScrollTrigger.update)

    const onGsapTick = (timeInSeconds) => {
      lenis.raf(timeInSeconds * 1000)
    }
    gsap.ticker.add(onGsapTick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(onGsapTick)
      lenis.off('scroll', ScrollTrigger.update)
      lenis.destroy()
    }
  }, [])

  useEffect(() => {
    const onMove = (event) => {
      const x = (event.clientX / window.innerWidth) * 2 - 1
      const y = -((event.clientY / window.innerHeight) * 2 - 1)
      mouseRef.current.x = x
      mouseRef.current.y = y
    }

    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useEffect(() => {
    if (!isModelLoaded) return undefined
    if (loaderLogoRef.current) {
      gsap.fromTo(
        loaderLogoRef.current,
        { opacity: 0, scale: 0.78, filter: 'drop-shadow(0 0 0 rgba(169,222,142,0.2))' },
        {
          opacity: 1,
          scale: 1.05,
          duration: 1.2,
          ease: 'power3.out',
          filter: 'drop-shadow(0 0 34px rgba(169,222,142,0.55))',
        },
      )
    }
    const timer = setTimeout(() => setShowLoader(false), 850)
    return () => clearTimeout(timer)
  }, [isModelLoaded])

  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 768px)', () => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
        },
      })

      timeline
        .to(sceneStateRef.current, { x: -2.35, spin: Math.PI * 2, duration: 1 })
        .to(sceneStateRef.current, { x: 2.35, spin: Math.PI * 4, duration: 1 })
        .to(
          sceneStateRef.current,
          { x: 0.1, y: -0.3, z: -6.4, duration: 1 },
          '>-0.05',
        )
    })

    mm.add('(max-width: 767px)', () => {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
        },
      })

      timeline
        .to(sceneStateRef.current, { x: -1.2, spin: Math.PI * 2, duration: 1 })
        .to(sceneStateRef.current, { x: 1.2, spin: Math.PI * 4, duration: 1 })
        .to(sceneStateRef.current, { x: 0.1, y: -0.2, z: -6.2, duration: 1 })
    })

    const reveals = gsap.utils.toArray('.reveal-group')
    reveals.forEach((group) => {
      gsap.fromTo(
        group.querySelectorAll('.fade-item'),
        { opacity: 0, y: 28 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.09,
          clearProps: 'transform',
          ease: 'power3.out',
          scrollTrigger: {
            trigger: group,
            start: 'top 85%',
          },
        },
      )
    })

    gsap.fromTo(
      '.contact-shell',
      { opacity: 0, y: 25, scale: 0.94 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 1.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#contact',
          start: 'top 72%',
        },
      },
    )

    gsap.utils.toArray('.zoom-box').forEach((box) => {
      gsap.fromTo(
        box,
        { opacity: 0, y: 26, scale: 0.92 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1,
          clearProps: 'transform',
          ease: 'power3.out',
          scrollTrigger: {
            trigger: box,
            start: 'top 82%',
          },
        },
      )
    })

    ScrollTrigger.refresh()

    return () => {
      mm.revert()
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
    }
  }, [])

  return (
    <div className="min-h-screen bg-[#184E77] text-white">
      <div className="pointer-events-none fixed inset-0 z-0 bg-[url('/water-background.png')] bg-cover bg-center bg-no-repeat" />
      <div className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#184e77]/45 via-[#184e77]/55 to-[#0d3a54]/72 backdrop-blur-[1px]" />

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
      </div>

      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-[#184E77] transition-all duration-700 ${showLoader ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <div className="loader-glow" />
        <img
          ref={loaderLogoRef}
          src="/involife-logo.png"
          alt="Involife logo"
          className={`w-52 transition-all duration-700 md:w-64 ${showLoader ? 'scale-100 opacity-100' : 'scale-125 opacity-0'}`}
        />
      </div>

      <nav className="fixed left-1/2 top-5 z-40 w-[min(94%,980px)] -translate-x-1/2 rounded-full border border-white/25 bg-[#1A759F]/22 px-4 py-2 shadow-[0_12px_35px_rgba(24,78,119,0.35)] backdrop-blur-xl md:px-7">
        <div className="mx-auto flex w-full items-center justify-between">
          <button
            type="button"
            onClick={() => document.getElementById('home')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex items-center gap-3.5"
          >
            <img src="/involife-logo.png" alt="Involife" className="h-12 w-12" />
            <span className="din-light text-2xl tracking-[0.14em] text-white/95">Involife</span>
          </button>
          <div className="hidden items-center gap-7 md:flex">
            {sections.map((section) => (
              <button
                key={section}
                type="button"
                onClick={() =>
                  document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' })
                }
                className="nav-link text-sm uppercase tracking-[0.2em] text-white/85 transition-all duration-300"
              >
                {section}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="pointer-events-none fixed inset-0 z-30 [&_*]:pointer-events-none">
        <Canvas
          camera={{ position: [0, 0, 8], fov: 33 }}
          dpr={[1, 1.7]}
          style={{ pointerEvents: 'none' }}
        >
          <ambientLight intensity={0.65} />
          <directionalLight position={[2, 2, 4]} intensity={1.35} color="#A9DE8E" />
          <directionalLight position={[-3, -1, 2]} intensity={0.8} color="#34A0A4" />
          <spotLight position={[0, 8, 8]} intensity={1.2} angle={0.35} penumbra={0.7} />
          <BottleModel
            sceneStateRef={sceneStateRef}
            mouseRef={mouseRef}
            onLoaded={() => setIsModelLoaded(true)}
          />
          <Environment preset="city" />
        </Canvas>
      </div>

      <main ref={containerRef} className="relative">
        <section
          id="home"
          className="reveal-group relative isolate flex min-h-screen items-center overflow-hidden px-6 pt-24 md:px-10"
        >
          <div className="absolute inset-0">
            <h1 className="hero-brand-title pointer-events-none absolute left-1/2 top-[28%] -z-10 -translate-x-1/2 -translate-y-1/2 select-none text-[16vw] leading-none tracking-[0.1em] text-white md:text-[10vw]">
              INVOLIFE
            </h1>
          </div>
          <div className="relative z-20 mt-10 max-w-xl p-2 md:mt-14 md:p-0">
            <p className="fade-item mb-4 text-xs uppercase tracking-[0.22em] text-[#A9DE8E] md:text-sm md:tracking-[0.26em]">
              Premium packaged drinking water
            </p>
            <h2 className="fade-item mb-5 text-3xl font-semibold leading-tight text-white md:text-4xl xl:text-[2.5rem] xl:leading-tight">
              Purity in every futuristic sip.
            </h2>
            <p className="fade-item max-w-md text-sm leading-relaxed text-[#6DC495] md:text-base">
              Involife blends advanced purification with balanced minerals, delivering hydration
              that feels clean, smooth, and elevated for modern lifestyles.
            </p>
          </div>
        </section>

        <section
          id="minerals"
          className="reveal-group flex min-h-screen items-center justify-end px-6 py-20 md:px-10"
        >
          <div
            className="zoom-box cursor-zoom max-w-2xl rounded-3xl border border-white/20 bg-white/10 p-7 shadow-2xl md:p-10"
            onMouseMove={handleBoxMove}
            onMouseLeave={resetBoxMove}
          >
            <p className="fade-item mb-4 text-xs uppercase tracking-[0.25em] text-[#A9DE8E]">
              Minerals in water
            </p>
            <h3 className="fade-item mb-6 text-3xl font-semibold md:text-5xl">Essential balance</h3>
            <div className="grid gap-4 text-[#6DC495] md:grid-cols-2">
              <article
                className="fade-item interactive-card cursor-zoom-shell h-full min-h-0 rounded-2xl"
                onMouseMove={handleBoxMove}
                onMouseLeave={resetBoxMove}
              >
                <div className="cursor-zoom-visual rounded-2xl border border-white/20 bg-[#1A759F]/24 p-4">
                  <h4 className="mb-2 font-semibold text-white">Calcium</h4>
                  <p>Supports bone strength and daily resilience for active routines.</p>
                </div>
              </article>
              <article
                className="fade-item interactive-card cursor-zoom-shell h-full min-h-0 rounded-2xl"
                onMouseMove={handleBoxMove}
                onMouseLeave={resetBoxMove}
              >
                <div className="cursor-zoom-visual rounded-2xl border border-white/20 bg-[#1A759F]/24 p-4">
                  <h4 className="mb-2 font-semibold text-white">Magnesium</h4>
                  <p>Aids muscle function and recovery while helping hydration efficiency.</p>
                </div>
              </article>
              <article
                className="fade-item interactive-card cursor-zoom-shell h-full min-h-0 rounded-2xl"
                onMouseMove={handleBoxMove}
                onMouseLeave={resetBoxMove}
              >
                <div className="cursor-zoom-visual rounded-2xl border border-white/20 bg-[#1A759F]/24 p-4">
                  <h4 className="mb-2 font-semibold text-white">Potassium</h4>
                  <p>Balances electrolytes for smoother fluid regulation and energy.</p>
                </div>
              </article>
              <article
                className="fade-item interactive-card cursor-zoom-shell h-full min-h-0 rounded-2xl"
                onMouseMove={handleBoxMove}
                onMouseLeave={resetBoxMove}
              >
                <div className="cursor-zoom-visual rounded-2xl border border-white/20 bg-[#1A759F]/24 p-4">
                  <h4 className="mb-2 font-semibold text-white">Bicarbonates</h4>
                  <p>Contributes to a clean, refreshing mouthfeel and mineral harmony.</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="why" className="reveal-group flex min-h-screen items-center px-6 py-20 md:px-10">
          <div
            className="zoom-box cursor-zoom max-w-2xl rounded-3xl border border-white/20 bg-white/10 p-7 shadow-2xl md:p-10"
            onMouseMove={handleBoxMove}
            onMouseLeave={resetBoxMove}
          >
            <p className="fade-item mb-4 text-xs uppercase tracking-[0.25em] text-[#A9DE8E]">
              Why choose involife
            </p>
            <h3 className="fade-item mb-6 text-3xl font-semibold md:text-5xl">Designed for wellness</h3>
            <div className="grid gap-4 text-[#6DC495] md:grid-cols-3">
              <article
                className="fade-item interactive-card cursor-zoom-shell h-full min-h-0 rounded-2xl"
                onMouseMove={handleBoxMove}
                onMouseLeave={resetBoxMove}
              >
                <div className="cursor-zoom-visual rounded-2xl border border-white/20 bg-[#1A759F]/24 p-4">
                  <h4 className="mb-2 font-semibold text-white">Absolute Purity</h4>
                  <p>Multi-stage filtration ensures a crystal-clean and trusted sip.</p>
                </div>
              </article>
              <article
                className="fade-item interactive-card cursor-zoom-shell h-full min-h-0 rounded-2xl"
                onMouseMove={handleBoxMove}
                onMouseLeave={resetBoxMove}
              >
                <div className="cursor-zoom-visual rounded-2xl border border-white/20 bg-[#1A759F]/24 p-4">
                  <h4 className="mb-2 font-semibold text-white">Wellness Driven</h4>
                  <p>Balanced minerals support hydration, recovery, and everyday health.</p>
                </div>
              </article>
              <article
                className="fade-item interactive-card cursor-zoom-shell h-full min-h-0 rounded-2xl"
                onMouseMove={handleBoxMove}
                onMouseLeave={resetBoxMove}
              >
                <div className="cursor-zoom-visual rounded-2xl border border-white/20 bg-[#1A759F]/24 p-4">
                  <h4 className="mb-2 font-semibold text-white">Premium Quality</h4>
                  <p>Refined taste and modern packaging for a high-end lifestyle choice.</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section
          id="contact"
          className="reveal-group flex min-h-screen items-center px-6 py-20 md:px-10"
        >
          <div className="contact-shell relative z-40 grid w-full max-w-6xl gap-10 rounded-[2rem] border border-white/25 bg-[#1A759F]/34 p-6 shadow-[0_24px_70px_rgba(7,42,67,0.35)] backdrop-blur-2xl md:grid-cols-2 md:p-10">
            <div>
              <p className="fade-item mb-4 text-xs uppercase tracking-[0.25em] text-[#A9DE8E]">
                Let us connect
              </p>
              <h3 className="fade-item text-4xl font-semibold leading-tight md:text-6xl">
                Contact Us Now
              </h3>
              <p className="fade-item mt-6 max-w-sm text-[#6DC495]">
                Partner with Involife for premium hydration solutions made for conscious
                consumers.
              </p>
            </div>
            <form
              ref={contactFormRef}
              onSubmit={handleContactSubmit}
              className="fade-item rounded-3xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-xl md:p-8"
            >
              <input type="hidden" name="_subject" value="New Involife Contact Form Submission" />
              <input type="hidden" name="_captcha" value="false" />
              <input type="hidden" name="_template" value="table" />
              <div className="space-y-4">
                <input
                  type="text"
                  name="name"
                  placeholder="Name"
                  required
                  className="w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 outline-none transition-all duration-300 focus:scale-[1.01] focus:border-[#A9DE8E] hover:border-white/40"
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  required
                  className="w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 outline-none transition-all duration-300 focus:scale-[1.01] focus:border-[#A9DE8E] hover:border-white/40"
                />
                <textarea
                  rows={5}
                  name="message"
                  placeholder="Message"
                  required
                  className="w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 outline-none transition-all duration-300 focus:scale-[1.01] focus:border-[#A9DE8E] hover:border-white/40"
                />
              </div>
              <button
                type="submit"
                className="mt-5 w-full rounded-xl bg-[#34A0A4] px-5 py-3 font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.02] hover:bg-[#1A759F] hover:shadow-[0_0_24px_rgba(169,222,142,0.3)]"
              >
                Send Inquiry
              </button>
              {contactStatus.message ? (
                <p
                  className={`mt-3 text-sm ${
                    contactStatus.type === 'success'
                      ? 'text-[#A9DE8E]'
                      : contactStatus.type === 'error'
                        ? 'text-[#ffd5d5]'
                        : 'text-white/85'
                  }`}
                >
                  {contactStatus.message}
                </p>
              ) : null}
            </form>
          </div>
        </section>
      </main>
    </div>
  )
}

useGLTF.preload('/models/involife-bottle.glb')

export default App
