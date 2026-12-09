import Link from "next/link";
import { Header } from "./header";
import { ChaptersWrapper, MobileChaptersDrawer } from "./chapters";
import { Content } from "./content";
import { Summary } from "./summary";
import { Footer } from "./footer";
import { Helper } from "./helper";
import { Shortcuts } from "./shortcuts";
import { SpeechInitializer } from "./speech-initializer";
import { ReaderStoreProvider, type SpeechMode } from "../_store/store";
import { getArticle, getArticleData, type ArticleData } from "@/lib/article";
import { getBookData, getBookChapters, getFlattenChapters, type BookData } from "@/lib/book";
import { getCurrentUser } from "@/lib/auth";
import { getUserAccess } from "@/lib/access";

interface Props {
	isPopup?: boolean;
	article_id?: string | null;
	book_id?: string | null;
	path?: string | null;
	speechMode?: SpeechMode;
}

/**
 * 阅读器主框架组件
 * 作为一个服务器组件，它负责承载 StoreProvider 并将初始参数下发给客户端状态机
 */
export async function Reader({ isPopup = true, article_id, book_id, path, speechMode }: Props) {
	const user = await getCurrentUser();
	const access = getUserAccess(user);
	
	let data: ArticleData | BookData | null = null;
	if (article_id) {
		data = await getArticleData(article_id);
	} else if (book_id) {
		const [bookData, chapters, flattenChapters] = await Promise.all([
			getBookData(book_id),
			getBookChapters(book_id),
			getFlattenChapters(book_id)
		]);

		if (bookData) {
			bookData.chapters = chapters;
			bookData.flattenChapters = flattenChapters;
			data = bookData;
		}
	}

	if (!data) {
		const backView = book_id ? "books" : "articles";
		return (
			<div className="flex flex-col items-center justify-center h-screen bg-base-100 text-base-content/60">
				<div className="text-xl font-medium mb-2">数据加载失败</div>
				<p className="text-sm mb-6">内容不存在或链路已失效</p>
				<Link href={`/dashboard?view=${backView}`} className="btn btn-primary btn-outline btn-sm px-8">
					返回
				</Link>
			</div>
		);
	}
	let content = "";
	if (article_id && 'content' in data && data.content) {
		content = await getArticle(data.content);
	}

	const isBookMode = !!book_id;

	return (
		<ReaderStoreProvider
			initialState={{
				article_id,
				book_id,
				path,
				mode: article_id ? 'article' : (book_id ? 'book' : null),
				data,
				content,
				speechMode,
				access,
			}}
		>
			<Helper />
			<Shortcuts />
			<SpeechInitializer />
			<div className="@container/reader flex flex-col h-dvh bg-base-100 text-base-content overflow-hidden relative pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
				<Header isPopup={isPopup} />

				{/* 中间主要区域：小屏上下排，compact 起正文和摘要两栏，阅读器宽度达到 680px 时增加章节栏 */}
				<main className="flex flex-col compact:flex-row flex-1 overflow-hidden">
					{/* 摘要区域：小屏在顶部横向滚动，compact 起固定为右侧栏 */}
					{access.canUseSummary && <Summary />}

					{/* 章节+正文容器：compact 起排在摘要左侧；章节目录只在 阅读器宽度达到 680px 时作为常驻侧栏显示 */}
					<div className="flex flex-1 flex-row overflow-hidden compact:order-first">
						{isBookMode && (
							<aside className="hidden w-40 @min-[680px]/reader:flex lg:w-48 xl:w-64 flex-col h-full flex-none">
								<ChaptersWrapper />
							</aside>
						)}
						<Content />
					</div>
				</main>

				{/* 阅读器窄于 680px 时使用抽屉目录，避免中等屏竖屏被章节栏挤占 */}
				{isBookMode && <MobileChaptersDrawer />}

				<Footer />
			</div>
		</ReaderStoreProvider>
	);
}
