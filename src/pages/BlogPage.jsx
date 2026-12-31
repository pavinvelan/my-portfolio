import { useState, useEffect } from 'react'
import { Helmet } from 'react-helmet-async'
import { personalData } from '@/utils/data/personal-data'
import BlogCard from '@/components/homepage/BlogCard'

function BlogPage() {
  const [blogs, setBlogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    const fetchBlogs = async () => {
      try {
        const res = await fetch(
          `https://dev.to/api/articles?username=${encodeURIComponent(personalData.devUsername)}`,
          { signal: controller.signal }
        )
        if (!res.ok) {
          throw new Error('Failed to fetch data')
        }
        const data = await res.json()
        setBlogs(Array.isArray(data) ? data : [])
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchBlogs()

    return () => controller.abort()
  }, [])

  const visibleBlogs = blogs.filter((blog) => blog?.cover_image)

  if (loading) {
    return (
      <div className="py-8 flex justify-center items-center min-h-[50vh]">
        <div className="text-slate-700 text-xl">Loading blogs...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-8 flex justify-center items-center min-h-[50vh]">
        <div className="text-red-600 text-xl">Error: {error}</div>
      </div>
    )
  }

  return (
    <div className="py-8">
      <Helmet>
        <title>Blog | PAVINVELAN S K - Software Developer</title>
        <meta
          name="description"
          content="Technical articles and posts by PAVINVELAN S K on software development, React, ASP.NET Core, AI, and IoT."
        />
        <link rel="canonical" href="https://pavinvelansk.onrender.com/blog" />
      </Helmet>
      <div className="flex justify-center my-5 lg:py-8">
        <div className="flex items-center">
          <span className="w-14 sm:w-24 h-[2px] bg-slate-200"></span>
          <span className="apple-glass-pill w-fit text-white p-2 px-4 sm:px-5 text-xl sm:text-2xl rounded-full">
            All Blog
          </span>
          <span className="w-14 sm:w-24 h-[2px] bg-slate-200"></span>
        </div>
      </div>

      {visibleBlogs.length === 0 ? (
        <div className="py-12 text-center text-slate-500 text-lg">
          No blog posts available yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 md:gap-5 lg:gap-8 xl:gap-10">
          {visibleBlogs.map((blog, i) => (
            <BlogCard blog={blog} key={blog.id || i} />
          ))}
        </div>
      )}
    </div>
  )
}

export default BlogPage
