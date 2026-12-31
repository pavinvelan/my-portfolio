import { CgGitFork } from "react-icons/cg"
import { IoStar } from "react-icons/io5"

function Footer() {
  return (
    <div className="relative z-10 border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto px-6 sm:px-12 lg:max-w-[70rem] xl:max-w-[76rem] 2xl:max-w-[92rem] py-6 lg:py-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm">
            © Developer Portfolio by{' '}
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://www.linkedin.com/in/pavinvelan/"
              className="text-slate-900 font-medium hover:underline transition-colors"
            >
              PAVINVELAN S K
            </a>
          </p>
          <div className="flex items-center gap-5">
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://github.com/pavinvelan/my-portfolio"
              className="flex items-center gap-2 uppercase hover:text-slate-900 transition-colors"
            >
              <IoStar />
              <span>Star</span>
            </a>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://github.com/pavinvelan/my-portfolio/fork"
              className="flex items-center gap-2 uppercase hover:text-slate-900 transition-colors"
            >
              <CgGitFork />
              <span>Fork</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Footer
