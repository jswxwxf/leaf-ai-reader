import { rustMacroNames } from './rust-macros';

const englishAbbreviation = /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc)\.|(?:\b[A-Za-z]\.){2,})$/i;
const englishInitial = /\b[A-Z]\.$/;
const afterEnglishPeriod = /^[.!?]*[”’"')\]}]*(?:\s|$)/;
const englishPeriodEnding = /\.[”’"')\]}]*$/;

function codeOperatorLength(text: string, index: number): number {
	const char = text[index];
	const next = text[index + 1];
	const afterNext = text[index + 2] ?? '';

	if (char === '!' && next === '=') return 1;
	if (char === '?' && next === '?' && afterNext === '=') return 3;

	// 可选链和非空断言必须紧接在操作数后面。
	if (!/[\w$)\]]/.test(text[index - 1] ?? '')) return 0;
	if (char === '?' && next === '.' && /[A-Za-z_$[(]/.test(afterNext)) return 2;
	if (char === '!' && next === '.' && /[A-Za-z_$]/.test(afterNext)) return 2;
	if (char === '!' && next === '[') return 1;
	return 0;
}

/**
 * 将文本拆分为句子
 */
export function splitSentences(text: string): string[] {
	if (!text.trim()) return [];

	const sentences: string[] = [];
	const terminators = "。！？；.!?……";
	const closers = "”’』」》）〉】〗｝\"')]}";

	let current = "";
	let depth = 0;
	const openers = "《(（[【〔";
	const closers_pair = "》)）]】〕";

	for (let i = 0; i < text.length; i++) {
		const char = text[i];
		current += char;

		// 追踪层级深度
		if (openers.includes(char)) depth++;
		if (closers_pair.includes(char)) depth = Math.max(0, depth - 1);

		// 遇到换行，强制切断
		if (char === '\n') {
			if (current.trim()) sentences.push(current.trim());
			current = "";
			depth = 0; // 换行重置深度，防止坏数据导致后续全失效
			continue;
		}

		// 检查是否遇到结束标点
		if (terminators.includes(char)) {
			const operatorLength = codeOperatorLength(text, i);
			if (operatorLength) {
				current += text.slice(i + 1, i + operatorLength);
				i += operatorLength - 1;
				continue;
			}
			if (char === '!') {
				const macroName = /([\p{ID_Continue}]+)!$/u.exec(current)?.[1];
				if (macroName && rustMacroNames.has(macroName)) continue;
			}
			if (char === '.' && (
				!afterEnglishPeriod.test(text.slice(i + 1)) || englishAbbreviation.test(current)
				|| englishInitial.test(current)
			)) continue;

			// 1. 尽可能多地吞掉连续的终结符 (如 …… 或 !!!)
			while (i + 1 < text.length && terminators.includes(text[i + 1])
				&& !codeOperatorLength(text, i + 1)) {
				const nextChar = text[++i];
				current += nextChar;
				// 即使是终结符，如果是括号，也要更新深度（虽然罕见）
				if (openers.includes(nextChar)) depth++;
				if (closers_pair.includes(nextChar)) depth = Math.max(0, depth - 1);
			}

			// 2. 尽可能吞掉后面的连续闭合符号 (如 》” )
			let swallowedAnyCloser = false;

			while (i + 1 < text.length && closers.includes(text[i + 1])) {
				current += text[++i];
				swallowedAnyCloser = true;
			}
			
			// 2. 决策是否在此处切断
			const nextChar = i + 1 < text.length ? text[i + 1] : null;
			const isAtBoundary = !nextChar || nextChar === '\n' || nextChar === ' ' || nextChar === '\u3000';

			if (isAtBoundary) {
				// 场景 A: 后面没内容了，或者紧跟着换行或空格 -> 无论什么符号都断句
				if (current.trim()) {
					sentences.push(current.trim());
				}
				current = "";
			} else {
				// 场景 B/C: 后面紧跟汉字或其他非空字符
				// 为了避免在书名号等标题/引用包裹符内部被终结符意外切断
				const nonSplittableClosers = "》〕〉】〗｝"; 
				const lastCloser = swallowedAnyCloser ? text[i] : null;
				const isInsideTitleOrQuotedRange = lastCloser && nonSplittableClosers.includes(lastCloser);

				if (!isInsideTitleOrQuotedRange) {
					// 如果没吞掉闭合符，或者是引号类闭合符，则断句
					if (current.trim()) {
						sentences.push(current.trim());
					}
					current = "";
				} else {
					// 书名号等特殊情况 -> 保持不断句
					continue;
				}
			}
		}

	}

	if (current.trim()) {
		sentences.push(current.trim());
	}

	return sentences.filter(Boolean);
}

export function escapeHtmlText(text: string): string {
	return text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

/**
 * 创建连续编号的 sentence span 注入器。
 *
 * 普通 HTML 清洗与后续 Markdown 后处理都通过同一个注入器复用既有分句规则，
 * 从而保证单篇文章内的 `s-N` 标识连续且唯一。
 */
export function createSentenceWrapper(initialSentenceId: number = 0) {
	let sentenceId = initialSentenceId;

	return (text: string): string => {
		let offset = 0;
		return splitSentences(text)
			.map((sentence, index, sentences) => {
				offset = text.indexOf(sentence, offset) + sentence.length;
				const separator = index < sentences.length - 1 && englishPeriodEnding.test(sentence)
					&& /\s/.test(text.charAt(offset)) ? ' ' : '';
				return `<span class="sentence" id="s-${++sentenceId}">${escapeHtmlText(sentence)}</span>${separator}`;
			})
			.join('');
	};
}
