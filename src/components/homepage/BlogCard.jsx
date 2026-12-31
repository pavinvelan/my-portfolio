import DecryptedText from '../DecryptedText'

function BlogCard({ blog }) {
  return (
    <a
      href={blog.url}
      target="_blank"
      rel="noopener noreferrer"
      className="apple-glass relative rounded-2xl overflow-hidden hover:scale-105 transition-transform duration-300"
    >
      <div className="h-44 lg:h-52 w-full rounded-t-lg overflow-hidden">
        <img
          src={blog.cover_image}
          alt={blog.title}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="p-3">
        <div className="text-lg font-semibold text-slate-900 line-clamp-2">
          <DecryptedText text={blog.title} animateOn="view" revealDirection="start" />
        </div>
        <div className="text-sm text-slate-600 mt-2 line-clamp-3 leading-relaxed">
          <DecryptedText text={blog.description} animateOn="view" revealDirection="start" maxIterations={10} />
        </div>
        <div className="flex items-center gap-3 mt-3">
          <span className="text-xs font-medium text-cyan-700">
            <DecryptedText text={new Date(blog.published_at).toLocaleDateString()} animateOn="view" revealDirection="start" />
          </span>
          <span className="text-xs text-slate-500">
            <DecryptedText text={`${blog.reading_time_minutes} min read`} animateOn="view" revealDirection="start" />
          </span>
        </div>
      </div>
    </a>
  )
}

export default BlogCard
