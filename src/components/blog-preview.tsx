'use client'

import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { INIT_DELAY } from '@/consts'
import { useMarkdownRender } from '@/hooks/use-markdown-render'
import { useSize } from '@/hooks/use-size'
import { BlogSidebar } from '@/components/blog-sidebar'
import { useConfigStore } from '@/app/(home)/stores/config-store'

type BlogPreviewProps = {
	markdown: string
	title: string
	tags: string[]
	date: string
	summary?: string
	cover?: string
	slug?: string
}

export function BlogPreview({ markdown, title, tags, date, summary, cover, slug }: BlogPreviewProps) {
	const { maxSM: isMobile } = useSize()
	const { content, toc, loading } = useMarkdownRender(markdown)
	const { siteContent } = useConfigStore()
	const summaryInContent = siteContent.summaryInContent ?? false
	const articleRef = useRef<HTMLElement>(null)

	useEffect(() => {
		const article = articleRef.current
		if (!article || loading) return

		const blocks = Array.from(article.querySelectorAll<HTMLElement>('.code-block-wrapper > pre'))
		let frame = 0
		const observer = new ResizeObserver(() => {
			cancelAnimationFrame(frame)
			frame = requestAnimationFrame(() => {
				// Native resizing writes an inline width. Only explicitly resized blocks
				// drive the card, so percentage widths cannot create a feedback loop.
				const resizedBlocks = blocks.filter(block => block.style.width)
				if (!resizedBlocks.length) return
				const width = Math.max(...resizedBlocks.map(block => block.getBoundingClientRect().width))
				const style = getComputedStyle(article)
				const inset = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
					+ parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)
				article.style.width = `${Math.ceil(width + inset)}px`
			})
		})
		blocks.forEach(block => observer.observe(block))
		return () => {
			observer.disconnect()
			cancelAnimationFrame(frame)
			article.style.removeProperty('width')
		}
	}, [content, loading])

	if (loading) {
		return <div className='text-secondary flex h-full items-center justify-center text-sm'>渲染中...</div>
	}

	return (
		<div className='blog-preview-layout mx-auto flex w-full items-start gap-6 px-6 pt-28 pb-12 max-sm:px-0'>
			<motion.article
				ref={articleRef}
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: INIT_DELAY }}
				className='card bg-article static w-[1200px] min-w-64 flex-none overflow-auto rounded-xl p-8'>
				<div>
					<div className='text-center text-2xl font-semibold'>{title}</div>

					<div className='text-secondary mt-4 flex flex-wrap items-center justify-center gap-3 px-8 text-center text-sm'>
						{tags.map(t => (
							<span key={t}>#{t}</span>
						))}
					</div>

					<div className='text-secondary mt-3 text-center text-sm'>{date}</div>

					{summary && summaryInContent && <div className='text-secondary mt-6 cursor-text text-center text-sm'>“{summary}”</div>}

					<div className='prose article-resizable-content mt-6 max-w-none cursor-text'>{content}</div>
				</div>
			</motion.article>

			{!isMobile && <BlogSidebar cover={cover} summary={summary} toc={toc} slug={slug} />}
		</div>
	)
}
