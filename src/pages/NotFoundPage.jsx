import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'

function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-900">
      <Helmet>
        <title>Page Not Found | PAVINVELAN S K</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>
      <h1 className="text-6xl font-bold text-slate-900 mb-4">404</h1>
      <h2 className="text-2xl mb-4">Page Not Found</h2>
      <p className="text-slate-600 mb-8">The page you're looking for doesn't exist.</p>
      <Link 
        to="/" 
        className="bg-slate-900 px-6 py-3 rounded-full text-white font-semibold hover:bg-slate-700 transition-colors duration-300 shadow-sm"
      >
        Go Home
      </Link>
    </div>
  )
}

export default NotFoundPage
