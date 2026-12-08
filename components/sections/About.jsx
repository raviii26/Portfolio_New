"use client";
import Image from "next/image";
import { motion } from "framer-motion";

export default function About() {
  return (
    <section
      id="about"
      className="w-full px-[5%] md:px-[10%] py-24 scroll-mt-20 font-Outfit bg-zinc-50 dark:bg-black transition-colors duration-500"
    >
      {/* Section Header */}
      <div className="flex flex-col items-center text-center mb-16 md:mb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-xs font-semibold uppercase tracking-widest text-zinc-600 dark:text-zinc-300 mb-6 shadow-sm"
        >
          <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#b820e6] to-[#da7d20]"></span>
          Introduction
        </motion.div>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-5xl lg:text-6xl font-bold text-zinc-900 dark:text-white tracking-tight"
        >
          Discover My{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#b820e6] to-[#da7d20]">
            Journey
          </span>
        </motion.h2>
      </div>

      <div className="flex w-full flex-col lg:flex-row items-center lg:items-start justify-center gap-12 lg:gap-20 max-w-5xl mx-auto">
        {/* Left: Image Section */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-[16rem] lg:w-1/3 relative mx-auto lg:mx-0"
        >
          <div className="absolute inset-0 bg-gradient-to-tr from-[#b820e6]/20 to-[#da7d20]/20 rounded-[2.5rem] transform -rotate-6 scale-105 blur-xl"></div>
          <Image
            src="/assets/user-image.jpeg"
            alt="Ravi Sharma Profile"
            width={400}
            height={480}
            className="w-full h-auto relative rounded-[2.5rem] shadow-2xl object-cover border border-white/50 dark:border-white/10 z-10 bg-zinc-100 dark:bg-zinc-800/50"
          />

          {/* Floating Tech Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.8, type: "spring", stiffness: 120 }}
            className="absolute right-0 md:-right-8 -bottom-4 md:-bottom-6 bg-white/95 dark:bg-zinc-800/95 backdrop-blur-lg px-4 md:px-5 py-3 md:py-4 rounded-2xl shadow-2xl border border-zinc-200/50 dark:border-zinc-700/50 flex items-center gap-3 md:gap-4 z-20"
          >
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-gradient-to-tr from-[#b820e6] to-[#da7d20] flex items-center justify-center text-white shadow-lg">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="16 18 22 12 16 6"></polyline>
                <polyline points="8 6 2 12 8 18"></polyline>
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-xs md:text-sm font-bold text-zinc-900 dark:text-white uppercase tracking-wider">
                Full Stack
              </span>
              <span className="text-xs md:text-sm text-zinc-500 dark:text-zinc-400 font-medium">
                Developer
              </span>
            </div>
          </motion.div>
        </motion.div>

        {/* Right: Content Section */}
        <div className="flex-1 w-full flex flex-col">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ delay: 0.2 }}
            className="mb-10 text-base md:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed font-light space-y-6"
          >
            <p>
              I&apos;m a Full Stack Developer with{" "}
              <strong className="font-medium text-zinc-900 dark:text-white">
                1 year of professional experience
              </strong>{" "}
              building responsive, reliable web applications end-to-end.
            </p>
            <p>
              On the frontend, I craft reusable UI components and responsive
              layouts with{" "}
              <strong className="font-medium text-zinc-900 dark:text-white">
                React.js, Angular, Next.js, JavaScript, TypeScript, Tailwind
                CSS, and Bootstrap
              </strong>
              .
            </p>
            <p>
              On the backend, I integrate RESTful APIs and build CRUD workflows
              with{" "}
              <strong className="font-medium text-zinc-900 dark:text-white">
                C#, .NET, ASP.NET Core, Node.js, and Express.js
              </strong>
              , backed by{" "}
              <strong className="font-medium text-zinc-900 dark:text-white">
                SQL Server, MySQL, PostgreSQL, and MongoDB
              </strong>
              .
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
