import { Routes, Route } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import BlogPage from './pages/BlogPage'
import NotFoundPage from './pages/NotFoundPage'

function App() {
  return (
    <>
      <Helmet>
        <title>PAVINVELAN S K - Software Developer</title>
        <meta
          name="description"
          content="PAVINVELAN S K is a Software Developer and Full-Stack Developer in Erode, Tamil Nadu specializing in React.js, C#, ASP.NET Core, Clean Architecture, PostgreSQL, REST APIs, Python, AI/LLM automation, and IoT."
        />
        <link rel="canonical" href="https://pavinvelansk.onrender.com/" />
        <meta property="og:title" content="PAVINVELAN S K - Software Developer in Erode" />
        <meta
          property="og:description"
          content="Full-Stack Software Developer in Erode, Tamil Nadu building web apps, APIs, AI/LLM automation, and IoT systems with React.js, C#, ASP.NET Core, and PostgreSQL."
        />
        <meta property="og:url" content="https://pavinvelansk.onrender.com/" />
        <meta property="og:image" content="https://pavinvelansk.onrender.com/og-image.png" />
      </Helmet>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="blog" element={<BlogPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}

export default App
