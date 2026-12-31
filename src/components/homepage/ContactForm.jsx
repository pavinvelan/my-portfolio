import { useState } from "react"
import { TbMailForward } from "react-icons/tb"
import { toast } from "react-toastify"
import { isValidEmail } from "@/utils/check-email"
import DoomThroneRobot from "./DoomThroneRobot"

const WEB3FORMS_KEY = import.meta.env.VITE_WEB3FORMS_KEY || "ba89d281-292d-41c8-a9f3-a6a2818801fa"
const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "")

async function safeParseJson(response) {
  const contentType = response.headers.get("content-type") || ""
  if (!contentType.includes("application/json")) return null
  try {
    return await response.json()
  } catch {
    return null
  }
}

function ContactForm() {
  const [error, setError] = useState({ email: false, required: false })
  const [isLoading, setIsLoading] = useState(false)
  const [userInput, setUserInput] = useState({
    name: "",
    email: "",
    message: "",
  })

  const checkRequired = (nextInput = userInput) => {
    if (nextInput.email.trim() && nextInput.message.trim() && nextInput.name.trim()) {
      setError((prev) => (prev.required ? { ...prev, required: false } : prev))
    }
  }

  const handleChange = (field, value) => {
    const nextInput = { ...userInput, [field]: value }
    setUserInput(nextInput)
    checkRequired(nextInput)
    if (field === "email" && error.email && isValidEmail(value.trim())) {
      setError((prev) => ({ ...prev, email: false }))
    }
  }

  const handleSendMail = async (e) => {
    e.preventDefault()

    const trimmedInput = {
      name: userInput.name.trim(),
      email: userInput.email.trim(),
      message: userInput.message.trim(),
    }

    const missingRequired = !trimmedInput.name || !trimmedInput.email || !trimmedInput.message
    const invalidEmail = Boolean(trimmedInput.email) && !isValidEmail(trimmedInput.email)

    if (missingRequired || invalidEmail) {
      setError({ required: missingRequired, email: invalidEmail })
      return
    }

    setError({ required: false, email: false })
    setIsLoading(true)

    let web3FormsMessage = ""

    try {
      // Try Web3Forms API first if a key is configured
      if (WEB3FORMS_KEY) {
        try {
          const response = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              access_key: WEB3FORMS_KEY,
              ...trimmedInput,
            }),
          })
          const data = await safeParseJson(response)

          if (response.ok && data?.success) {
            toast.success("Message sent successfully!")
            setUserInput({ name: "", email: "", message: "" })
            window.dispatchEvent(new CustomEvent("contact-form-submitted"))
            return
          }
          web3FormsMessage = data?.message || ""
        } catch {
          // Fall through to local backend API fallback
        }
      }

      // Fallback to local backend API
      const localResponse = await fetch(`${API_BASE_URL}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(trimmedInput),
      })
      const localData = await safeParseJson(localResponse)

      if (localResponse.ok && localData?.success) {
        toast.success("Message sent successfully!")
        setUserInput({ name: "", email: "", message: "" })
        window.dispatchEvent(new CustomEvent("contact-form-submitted"))
      } else {
        toast.error(localData?.message || web3FormsMessage || "Failed to send message. Please try again.")
      }
    } catch {
      toast.error(web3FormsMessage || "Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div>
      <p className="font-semibold mb-5 text-slate-900 text-lg sm:text-xl uppercase">Contact with me</p>
      <div className="relative max-w-3xl text-slate-900 rounded-2xl apple-glass p-4 lg:p-6">
        {/* Doctor Doom robot: arcane rift entry -> conjures Iron Throne -> sits regally */}
        <DoomThroneRobot />

        <p className="text-sm text-slate-600">
          {"If you have any questions or concerns, please don't hesitate to contact me. I am open to any work opportunities that align with my skills and interests."}
        </p>
        <form onSubmit={handleSendMail} noValidate className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="contact-name" className="text-base font-medium text-slate-800">Your Name: </label>
            <input
              id="contact-name"
              name="name"
              className="apple-glass-input w-full rounded-xl ring-0 outline-0 transition-colors duration-300 px-3 py-2"
              type="text"
              maxLength="100"
              required
              onChange={(e) => handleChange("name", e.target.value)}
              onBlur={() => checkRequired()}
              value={userInput.name}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="contact-email" className="text-base font-medium text-slate-800">Your Email: </label>
            <input
              id="contact-email"
              name="email"
              className="apple-glass-input w-full rounded-xl ring-0 outline-0 transition-colors duration-300 px-3 py-2"
              type="email"
              maxLength="100"
              required
              value={userInput.email}
              onChange={(e) => handleChange("email", e.target.value)}
              onBlur={() => {
                const emailValue = userInput.email.trim()
                setError((prev) => ({
                  required:
                    emailValue && userInput.message.trim() && userInput.name.trim()
                      ? false
                      : prev.required,
                  email: Boolean(emailValue) && !isValidEmail(emailValue),
                }))
              }}
            />
            {error.email && (
              <p className="text-sm text-red-600">Please provide a valid email!</p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="contact-message" className="text-base font-medium text-slate-800">Your Message: </label>
            <textarea
              id="contact-message"
              className="apple-glass-input w-full rounded-xl ring-0 outline-0 transition-colors duration-300 px-3 py-2"
              maxLength="500"
              name="message"
              required
              onChange={(e) => handleChange("message", e.target.value)}
              onBlur={() => checkRequired()}
              rows="4"
              value={userInput.message}
            />
          </div>

          <div className="flex flex-col items-center gap-2">
            {error.required && (
              <p className="text-sm text-red-600">
                All fields are required!
              </p>
            )}
            <button
              type="submit"
              className="flex items-center gap-1 hover:gap-3 rounded-full bg-slate-900 hover:bg-slate-700 px-5 md:px-12 py-2.5 md:py-3 text-center text-xs md:text-sm font-medium uppercase tracking-wider text-white no-underline transition-all duration-200 ease-out hover:no-underline md:font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              <span>{isLoading ? 'Sending...' : 'Send Message'}</span>
              <TbMailForward className="mt-1" size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ContactForm
