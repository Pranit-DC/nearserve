"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { Coordinates, GeocodeResult } from "@/lib/location"

type Status = "idle" | "locating" | "success" | "error"

export function useLocation() {
  const [status, setStatus] = useState<Status>("idle")
  const [coords, setCoords] = useState<Coordinates | null>(null)
  const [place, setPlace] = useState<GeocodeResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const getCurrentPosition = useCallback(() => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setError(null)
    setPlace(null)
    setCoords(null)
    if (!window.isSecureContext || !("geolocation" in navigator)) {
      setError("Location requires HTTPS and a browser with location support. You can enter your address manually.")
      setStatus("error")
      return
    }
    setStatus("locating")
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (controller.signal.aborted) return
        const coordinates = { lat: position.coords.latitude, lng: position.coords.longitude }
        setCoords(coordinates)
        try {
          const response = await fetch(`/api/reverse-geocode?lat=${coordinates.lat}&lng=${coordinates.lng}`, {
            signal: controller.signal,
          })
          const data = await response.json()
          if (!response.ok || !data.result) {
            throw new Error("We found your location but couldn't look up the address. Please enter it manually or try again.")
          }
          if (controller.signal.aborted) return
          setPlace(data.result)
          setStatus("success")
        } catch (error) {
          if (controller.signal.aborted) return
          setError(error instanceof Error ? error.message : "Address lookup failed. Please enter your address manually.")
          setStatus("error")
        }
      },
      (error) => {
        if (controller.signal.aborted) return
        const messages: Record<number, string> = {
          1: "Location permission is blocked. Allow location in your browser settings, or enter your address manually.",
          2: "Your location is unavailable. Check your device location settings, or enter your address manually.",
          3: "Finding your location took too long. Try again, or enter your address manually.",
        }
        setError(messages[error.code] ?? "Unable to find your location. Please enter your address manually.")
        setStatus("error")
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 }
    )
  }, [])

  useEffect(() => () => abortRef.current?.abort(), [])

  return { status, coords, place, error, getCurrentPosition }
}
