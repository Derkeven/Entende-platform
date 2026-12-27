"use client"

import { useEffect } from "react"

export function CinematicMotion() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduceMotion) return

    const progress = document.createElement("div")
    progress.className = "cinematic-progress"
    progress.setAttribute("aria-hidden", "true")
    document.body.appendChild(progress)

    let ticking = false
    const updateProgress = () => {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight
        progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`
        ticking = false
      })
    }
    window.addEventListener("scroll", updateProgress, { passive: true })
    window.addEventListener("resize", updateProgress)
    updateProgress()

    if (!("IntersectionObserver" in window) || !Element.prototype.animate) {
      return () => {
        window.removeEventListener("scroll", updateProgress)
        window.removeEventListener("resize", updateProgress)
        progress.remove()
      }
    }

    const seen = new WeakSet<Element>()
    const selector = "main h1, main h2, main h3, main article, main section > div, [data-cinematic]"
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        observer.unobserve(entry.target)
        entry.target.animate(
          [
            { opacity: 0, transform: "translateY(24px)", filter: "blur(5px)" },
            { opacity: 1, transform: "translateY(0)", filter: "blur(0)" },
          ],
          { duration: 780, easing: "cubic-bezier(.2,.72,.2,1)", fill: "both" },
        )
      })
    }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" })

    const scan = () => {
      document.querySelectorAll(selector).forEach((element) => {
        if (seen.has(element)) return
        seen.add(element)
        observer.observe(element)
      })
    }
    scan()
    let scheduled = false
    const mutations = new MutationObserver(() => {
      if (scheduled) return
      scheduled = true
      requestAnimationFrame(() => { scheduled = false; scan() })
    })
    mutations.observe(document.body, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      mutations.disconnect()
      window.removeEventListener("scroll", updateProgress)
      window.removeEventListener("resize", updateProgress)
      progress.remove()
    }
  }, [])

  return null
}
