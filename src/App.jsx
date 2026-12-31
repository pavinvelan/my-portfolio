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
          content="Portfolio of PAVINVELAN S K, a Software Developer specializing in React.js, C#, ASP.NET Core, Clean Architecture, PostgreSQL, REST APIs, AI/LLM automation, and IoT."
        />
        <link rel="canonical" href="https://pavinvelansk.onrender.com/" />
        <meta property="og:title" content="PAVINVELAN S K - Software Developer" />
        <meta
          property="og:description"
          content="Portfolio of PAVINVELAN S K — Software Developer building full-stack web apps, APIs, AI automation, and IoT solutions with React.js, C#, ASP.NET Core, and PostgreSQL."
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
