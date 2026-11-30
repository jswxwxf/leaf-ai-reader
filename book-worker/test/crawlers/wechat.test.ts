import { describe, it, expect } from 'vitest';
import { parseHTML } from 'linkedom';
import { splitSentences } from '../../src/utils/sentence';
import { cleanHtml } from '../../src/utils/html';
import { extract } from '../../src/crawlers/wechat';

describe('WeChat Sentence Splitting', () => {
    it('应该正确处理带有书名号和问号的句子，不让收尾符号掉队', () => {
        const text = '《欧洲文明在惧怕谁？》';
        const result = splitSentences(text);
        expect(result).toEqual(['《欧洲文明在惧怕谁？》']);
    });

    it('应该正确处理带有引号的对话', () => {
        const text = '他问：“你好吗？”我回答：“挺好的。”';
        const result = splitSentences(text);
        expect(result).toEqual(['他问：“你好吗？”', '我回答：“挺好的。”']);
    });

    it('应该处理包含双重书名号和问号的长难句', () => {
        const text = '且不说我在《《指环王》密码（上）：欧洲文明在惧怕谁？》系列开篇就已经解释了托尔金所处的时代给他的难言之隐';
        const result = splitSentences(text);
        expect(result).toEqual([
            '且不说我在《《指环王》密码（上）：欧洲文明在惧怕谁？》系列开篇就已经解释了托尔金所处的时代给他的难言之隐'
        ]);
    });

    it('不应该在书名号或括号内的冒号处断句 (用户请求测试)', () => {
        const text = 'K型分化的问题，以前讨论过多次，见《孙立平：一个字母，象征一个时代》。';
        const result = splitSentences(text);
        expect(result).toEqual(['K型分化的问题，以前讨论过多次，见《孙立平：一个字母，象征一个时代》。']);
    });

    it('应该在句号加右括号后紧接正文时断句', () => {
        const text = '辛劳只是一个结果，是“被动勤劳”而不是“主动勤劳”。）即便在2026年前三个月';
        const result = splitSentences(text);
        expect(result).toEqual([
            '辛劳只是一个结果，是“被动勤劳”而不是“主动勤劳”。）',
            '即便在2026年前三个月'
        ]);
    });

    it('应该正确处理中文分号断句', () => {
        const text = '第一句；第二句。';
        const result = splitSentences(text);
        expect(result).toEqual(['第一句；', '第二句。']);
    });

    it('应该正确处理标准的句号断句', () => {
        const text = '第一句。 第二句。';
        const result = splitSentences(text);
        expect(result).toEqual(['第一句。', '第二句。']);
    });

    it('不应该将换行符之后的内容强行合并', () => {
        const text = '第一句。\n第二句。';
        const result = splitSentences(text);
        expect(result).toEqual(['第一句。', '第二句。']);
    });

    it('应该处理普通的无标点文本', () => {
        const text = '没有标点的段落';
        const result = splitSentences(text);
        expect(result).toEqual(['没有标点的段落']);
    });
});

describe('WeChat Crawler cleanHtml', () => {
    it('preserves generic types and comparison operators as visible text', () => {
        const { document } = parseHTML(
            '<div><p>Use Array&lt;T&gt; when count &lt;= limit &amp;&amp; count &gt;= zero. Continue.</p>'
            + '<p><code>Array&lt;T&gt;</code> works.</p></div>'
        );
        const cleaned = cleanHtml(document.querySelector('div'));
        const parsed = parseHTML(cleaned).document;

        expect(Array.from(parsed.querySelectorAll('p:first-child .sentence'), node => node.textContent)).toEqual([
            'Use Array<T> when count <= limit && count >= zero.',
            'Continue.',
        ]);
        expect(parsed.querySelector('.sentence code')?.textContent).toBe('Array<T>');
    });

    it('应该清洗嵌套 span 和 b 标签中的电影介绍片段，并打印结果', () => {
        const inputHtml = `
            <div id="js_content">
                <p><span><span><span>准新郎</span></span></span><b><span><span>查理</span></span><span><span>（罗伯特·帕丁森 饰）</span></span></b><span><span><span>，正在逐字打磨婚礼誓词。</span></span></span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">准新郎<b>查理（罗伯特·帕丁森 饰）</b>，正在逐字打磨婚礼誓词。</span></p>';
        expect(cleaned).toBe(expected);
    });

    it('应该清洗设置路径加粗片段，并打印结果', () => {
        const inputHtml = `
            <div id="js_content">
                <p><span><span>在</span></span><strong><span><span>「设置 &gt; 辅助功能 &gt; 键盘与键入」</span></span></strong><span><span>中，找到以下三个选项：</span></span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">在<strong>「设置 > 辅助功能 > 键盘与键入」</strong>中，找到以下三个选项：</span></p>';
        expect(cleaned).toBe(expected);
    });

    it('应该缝合闭合引号后继续叙述的同一句', () => {
        const inputHtml = `
            <div id="js_content">
                <p><span>他说：</span><strong><span>「我不去了」</span></strong><span>然后离开。</span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">他说：<strong>「我不去了」</strong>然后离开。</span></p>';
        expect(cleaned).toBe(expected);
    });

    it('应该正确清洗包含多个 span 和 leaf 属性的复杂微信 HTML (用户请求测试)', () => {
        const inputHtml = `
            <div id="js_content">
                <p style="margin-left: 8px; margin-right: 8px; text-align: justify; line-height: 1.75em; visibility: visible;"><span style="font-family: 微软雅黑; font-size: 16px; visibility: visible;" mpa-font-style="mnwzzv6ib6h"><font face="微软雅黑" style="visibility: visible;"><span leaf="" style="visibility: visible;"><span textstyle="" style="letter-spacing: 1px; visibility: visible;">为啥我说这些人观念朴素呢？一个关键问题，线下店到底是怎么丢掉自己的优势的？如果去过中关村之前的那几个电脑城，或者你在线下店买到的东西出了问题，你才能意识到线上店的优势有多大，那些被迫关闭的线下商场，没一个是冤枉的。</span></span></font></span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">为啥我说这些人观念朴素呢？</span><span class="sentence" id="s-2">一个关键问题，线下店到底是怎么丢掉自己的优势的？</span><span class="sentence" id="s-3">如果去过中关村之前的那几个电脑城，或者你在线下店买到的东西出了问题，你才能意识到线上店的优势有多大，那些被迫关闭的线下商场，没一个是冤枉的。</span></p>';

        expect(cleaned).toBe(expected);
    });

    it('应该清洗带 style 和 leaf 属性的财富存量 HTML 并打印结果', () => {
        const inputHtml = `
            <div id="js_content">
                <p style="visibility: visible;"><span leaf="" style="visibility: visible;">目前我国没有官方实时发布的“财富存量总额”方面的数据，但可以根据中国社会科学院国家资产负债表研究中心（CNBS）2023年末发布的估算数据，看出2022年我国财富总量与分布的大体图景：</span><span leaf="" style="visibility: visible;"><br style="visibility: visible;"></span><span leaf="" style="visibility: visible;"><br style="visibility: visible;"></span><span leaf="" style="visibility: visible;">2022年中国社会净财富总额约 790万亿 人民币。这个数字是总资产减去总负债后的净值，可以理解为当时国家、企业、居民真正拥有的财富总和。</span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">目前我国没有官方实时发布的“财富存量总额”方面的数据，但可以根据中国社会科学院国家资产负债表研究中心（CNBS）2023年末发布的估算数据，看出2022年我国财富总量与分布的大体图景：</span><br /><br /><span class="sentence" id="s-2">2022年中国社会净财富总额约 790万亿 人民币。</span><span class="sentence" id="s-3">这个数字是总资产减去总负债后的净值，可以理解为当时国家、企业、居民真正拥有的财富总和。</span></p>';
        expect(cleaned).toBe(expected);
    });

    it('应该清洗已移除属性的 highWaterMark HTML 并打印结果', () => {
        const inputHtml = `
            <div id="js_content">
                <p><span>大多数开发者在文档中看到&nbsp;</span><code><span>highWaterMark</span></code><span>&nbsp;时，会形成一个合理的假设：这是内存上限。当缓冲区达到这个数值时，Node.js 停止接受数据。也许会抛异常，也许会暂停。总之，运行时会保护你。</span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">大多数开发者在文档中看到<code>highWaterMark</code>时，会形成一个合理的假设：这是内存上限。</span><span class="sentence" id="s-3">当缓冲区达到这个数值时，Node.js 停止接受数据。</span><span class="sentence" id="s-4">也许会抛异常，也许会暂停。</span><span class="sentence" id="s-5">总之，运行时会保护你。</span></p>';
        expect(cleaned).toBe(expected);
    });

    it('应该清洗以 code 开头的 highWaterMark HTML 并打印结果', () => {
        const inputHtml = `
            <div id="js_content">
                <p><code><span>highWaterMark</span></code><span>&nbsp;是一个建议性阈值。当内部缓冲区达到这个值时，</span><code><span>.write()</span></code><span>&nbsp;返回&nbsp;</span><code><span>false</span></code><span>。仅此而已。你刚写入的那个块把缓冲区推过了阈值，于是流告诉你：停下来，等它排空。没有异常，没有自动暂停，没有熔断器。如果你无视那个&nbsp;</span><code><span>false</span></code><span>&nbsp;继续调用&nbsp;</span><code><span>.write()</span></code><span>，Node.js 就继续缓冲。你推入的每一个块都会被添加到一个没有上限的内部队列中，直到 V8 堆耗尽空间、进程死亡。</span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1"><code>highWaterMark</code>是一个建议性阈值。</span><span class="sentence" id="s-2">当内部缓冲区达到这个值时，<code>.write()</code>返回<code>false</code>。</span><span class="sentence" id="s-5">仅此而已。</span><span class="sentence" id="s-6">你刚写入的那个块把缓冲区推过了阈值，于是流告诉你：停下来，等它排空。</span><span class="sentence" id="s-7">没有异常，没有自动暂停，没有熔断器。</span><span class="sentence" id="s-8">如果你无视那个<code>false</code>继续调用<code>.write()</code>，Node.js 就继续缓冲。</span><span class="sentence" id="s-11">你推入的每一个块都会被添加到一个没有上限的内部队列中，直到 V8 堆耗尽空间、进程死亡。</span></p>';
        expect(cleaned).toBe(expected);
    });


    it('应该正确合并相邻的行内元素而不产生多余的段落', () => {
        const { document } = parseHTML(`
            <div id="js_content">
                <section>
                    <span>上篇《</span>
                    <span>指环王密码</span>
                    <span>》</span>
                </section>
            </div>
        `);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">上篇《指环王密码》</span></p>';
        expect(cleaned).toBe(expected);

    });

    it('应该正确清洗微信典型的复杂嵌套 HTML 并合并被切断的句子', () => {
        const messyHtml = `
            <div id="js_content">
                <p style="margin-left: 16px;margin-right: 16px;"><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;">西北大学</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;">终于站出来了，此时，离</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;">我周一</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;">发的</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;">《</span><a href="https://mp.weixin.qq.com/s..."><span textstyle="" style="font-size: 16px;">一觉醒来，贾浅浅终于变成董小姐了</span></a><span textstyle="" style="font-size: 16px;">》</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;">已经三天。在这篇文章中，</span><span textstyle="" style="font-size: 16px;font-weight: bold;">我</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;font-weight: bold;">把小贾论文抄袭这事上升到</span></span></font><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;font-weight: bold;">“董小姐同类腐败链</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;font-weight: bold;">“</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;font-weight: bold;">的高度，</span></span></font></span><span style="font-family: 宋体;font-size: 10.5pt;"><font face="宋体"><span leaf=""><span textstyle="" style="font-size: 16px;font-weight: bold;">目的就是推进议程。</span></span></font></span></p>
            </div>
        `;
        const { document } = parseHTML(messyHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">西北大学终于站出来了，此时，离我周一发的《一觉醒来，贾浅浅终于变成董小姐了》已经三天。</span><span class="sentence" id="s-2">在这篇文章中，我把小贾论文抄袭这事上升到“董小姐同类腐败链“的高度，目的就是推进议程。</span></p>';

        expect(cleaned).toBe(expected);
    });


    it('应该正确清洗带有 section 和 leaf 属性的复杂微信 HTML', () => {
        const inputHtml = `
            <div id="js_content">
                <section style="margin-left: 16px;margin-right: 16px;line-height: 1.75em;margin-bottom: 20px;"><span style="font-family: 宋体;font-size: 17px;color: rgb(65, 70, 75);"><span leaf="">我能想象他们的心情，这帮人读我文章时，一定是非常高傲的，他们一定不断默念着：“作者就是个傻叉，我比他懂《指环王》多了，我就是要跟他抬杠一下，证明这一点！”</span></span></section>
                <section style="margin-left: 16px;margin-right: 16px;line-height: 1.75em;margin-bottom: 20px;"><span style="color: rgb(65, 70, 75);"><span style="font-family: 宋体;font-size: 17px;"><span leaf="">好吧，可能我不如您懂指环王。但我要说：</span></span><strong><span style="font-family: 宋体;"><span leaf="">一个人若以这种高傲的心态去读书览文，看的再多也只是在浪费时间。</span></span></strong></span></section>
                <section style="margin-left: 16px;margin-right: 16px;line-height: 1.75em;margin-bottom: 20px;"><span style="font-family: 宋体;font-size: 17px;color: rgb(65, 70, 75);"><span leaf="">因为骄傲会封闭你的大脑和内心，让你无法获得新启发和新知识。</span></span></section>
                <section style="margin-left: 16px;margin-right: 16px;line-height: 1.75em;margin-bottom: 20px;"><span style="color: rgb(65, 70, 75);font-family: 宋体;"><span leaf="">抛开成见，请思考一下，《指环王》之中有没有历史的影子呢？</span></span></section>
                <section style="margin-left: 16px;margin-right: 16px;line-height: 1.75em;margin-bottom: 20px;"><span style="font-family: 宋体;color: rgb(65, 70, 75);"><span leaf="">当然是有的。</span></span></section>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = `<p><span class="sentence" id="s-1">我能想象他们的心情，这帮人读我文章时，一定是非常高傲的，他们一定不断默念着：“作者就是个傻叉，我比他懂《指环王》多了，我就是要跟他抬杠一下，证明这一点！”</span></p>
<p><span class="sentence" id="s-2">好吧，可能我不如您懂指环王。</span><span class="sentence" id="s-3">但我要说：<strong>一个人若以这种高傲的心态去读书览文，看的再多也只是在浪费时间。</strong></span></p>
<p><span class="sentence" id="s-5">因为骄傲会封闭你的大脑和内心，让你无法获得新启发和新知识。</span></p>
<p><span class="sentence" id="s-6">抛开成见，请思考一下，《指环王》之中有没有历史的影子呢？</span></p>
<p><span class="sentence" id="s-7">当然是有的。</span></p>`;

        expect(cleaned).toBe(expected);

    });

    it('应该正确清洗包含 Light Phone 评价的复杂微信 HTML (用户请求测试)', () => {
        const inputHtml = `
            <div id="js_content">
                <p><span leaf=""><span textstyle="" style="letter-spacing: normal;">海外媒体是这么评价 Light Phone 三代的：「极简主义被拉伸到令人沮丧的程度」，「一台越来越像智能机的傻瓜手机」。也不能怪他们：AMOLED 屏幕、摄像头、NFC 支付、指纹解锁……只看参数表的话，你很容易以为这就是一台智能机。</span></span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">海外媒体是这么评价 Light Phone 三代的：「极简主义被拉伸到令人沮丧的程度」，「一台越来越像智能机的傻瓜手机」。</span><span class="sentence" id="s-2">也不能怪他们：AMOLED 屏幕、摄像头、NFC 支付、指纹解锁……</span><span class="sentence" id="s-3">只看参数表的话，你很容易以为这就是一台智能机。</span></p>';

        expect(cleaned).toBe(expected);
    });

    it('应该保留 <br> 标签', () => {
        const inputHtml = `
            <div id="js_content">
                <p>第一行<br>第二行</p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">第一行</span><br /><span class="sentence" id="s-2">第二行</span></p>';
        expect(cleaned).toBe(expected);
    });

    it('应该正确缝合被 sup/sub 引文切断的句子 (回归测试)', () => {
        const inputHtml = `
            <div id="js_content">
                <p>正确的知识<sup>[5]</sup>是成功的知识，即是说，它跟随有决心或判断<sup>[6]</sup>，后者便会引导成功的行动<sup>[7]</sup>。</p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        expect(cleaned).toContain('<span class="sentence" id="s-1">正确的知识<sup>[5]</sup>是成功的知识，即是说，它跟随有决心或判断<sup>[6]</sup>，后者便会引导成功的行动<sup>[7]</sup>。</span>');
    });

    it('应该正确缝合被加粗标签且没有标点切断的句子 (回归测试)', () => {
        const inputHtml = `
            <div id="js_content">
                <p>作为人类，我们本能的都想要寻求确定性，但是<b>绝对的确定性是不存在的</b>，我们终究得面对不确定。</p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        expect(cleaned).toContain('<span class="sentence" id="s-1">作为人类，我们本能的都想要寻求确定性，但是<b>绝对的确定性是不存在的</b>，我们终究得面对不确定。</span>');
    });

    it('应该在加粗标签结束处正确断句', () => {
        const inputHtml = `
            <div id="js_content">
                <p><font><span><span>最近被热烈讨论的漫剧爆款</span></span></font><font><span><span>——</span></span></font><b><font><span><span>《菩提临世真人</span></span></font><font><span><span>AI版》《斩仙台下，我震惊了诸神》《西游，错把玉帝当亲爹》，我们既可以说是西游的再次胜利，也可以说是凡人的节节败退。</span></span></font></b><font><span><span>其对权力和背景的跪舔，已经到了疯魔的程度。那个</span></span></font><font><span><span>“我自横棍向天笑”的齐天大圣，已变成在菩提祖师怀里撒娇的嘤嘤怪。</span></span></font></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        const expected = '<p><span class="sentence" id="s-1">最近被热烈讨论的漫剧爆款——<b>《菩提临世真人AI版》《斩仙台下，我震惊了诸神》《西游，错把玉帝当亲爹》，我们既可以说是西游的再次胜利，也可以说是凡人的节节败退。</b></span><span class="sentence" id="s-3">其对权力和背景的跪舔，已经到了疯魔的程度。</span><span class="sentence" id="s-4">那个“我自横棍向天笑”的齐天大圣，已变成在菩提祖师怀里撒娇的嘤嘤怪。</span></p>';
        expect(cleaned).toBe(expected);
    });

    it('应该打印嵌套加粗斜体片段清洗后的结果', () => {
        const inputHtml = `
            <div id="js_content">
                <p><em><strong><span><span>想住，</span></span></strong></em><em><strong><span><span>得</span></span></strong></em><em><strong><span><span>再</span></span></strong></em><em><strong><span><span>补几百几千</span></span></strong></em><span><em><strong><span>差价</span></strong></em></span></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        expect(cleaned).toBe('<p><span class="sentence" id="s-1"><em><strong>想住，</strong></em><em><strong>得</strong></em><em><strong>再</strong></em><em><strong>补几百几千</strong></em><em><strong>差价</strong></em></span></p>');
    });

    it('应该打印嵌套 strong 微信片段清洗后的结果', () => {
        const inputHtml = `
            <div id="js_content">
                <p><span><span>自从2020年的</span></span><strong><span><span>《亚伯拉罕协议》签署以来，阿联酋</span></span><strong><span><span>成为26年来首个与以色列关系正常化的阿拉伯国家。两个国家都有共同的敌人，于是迅速走近。伊朗攻击阿联酋后，阿联酋总统</span></span></strong><span><span>MBZ迅速致电以色列总理内塔尼亚胡，希望获得以色列的支持。内塔尼亚胡一声令下，</span></span><span><span><span><span>一套“铁穹”防空系统被部署到了阿联酋。一整套电池、拦截弹和数十名以色列国防军操作员悄然进驻阿布扎比。这也是以色列首次向阿拉伯国家派出作战部队。</span></span></span></span></strong></p>
            </div>
        `;
        const { document } = parseHTML(inputHtml);
        const jsContent = document.getElementById('js_content');
        const cleaned = cleanHtml(jsContent);

        expect(cleaned).toContain('class="sentence"');
        expect(cleaned).toContain('自从2020年的');
        expect(cleaned).toContain('这也是以色列首次向阿拉伯国家派出作战部队。');

        const sentenceContents = Array.from(cleaned.matchAll(/<span class="sentence" id="s-\d+">([\s\S]*?)<\/span>/g))
            .map(match => match[1]);
        expect(sentenceContents.length).toBeGreaterThan(0);
        sentenceContents.forEach(content => {
            const openStrongCount = content.match(/<strong>/g)?.length ?? 0;
            const closeStrongCount = content.match(/<\/strong>/g)?.length ?? 0;
            expect(openStrongCount).toBe(closeStrongCount);
        });
    });

});

describe('WeChat JS Content Extraction', () => {
    it('应该能从包含 JsDecode 的 HTML 源码中提取正文', () => {
        const rawHtml = `
            <html>
                <head>
                    <meta property="og:title" content="测试标题" />
                </head>
                <body>
                    <div id="js_content"></div>
                    <script>
                        window.text_page_info = {
                            content: JsDecode('第一段内容\\x0a\\x0a第二段内容带有转义\\x22引号\\x22'),
                        };
                    </script>
                </body>
            </html>
        `;

        const { document } = parseHTML(rawHtml);
        const result = extract(document, rawHtml);

        expect(result).not.toBeNull();
        expect(result?.title).toBe('测试标题');
        expect(result?.content).toContain('第一段内容');
        expect(result?.content).toContain('第二段内容带有转义"引号"');
        expect(result?.content).toContain('class="sentence"');
        expect(result?.content).toContain('id="s-1"');
    });

    it('如果 DOM 中已有 js_content，则应优先使用 DOM 提取', () => {
        const rawHtml = `
            <html>
                <body>
                    <div id="js_content"><p>DOM内容</p></div>
                    <script>
                        content: JsDecode('JS内容'),
                    </script>
                </body>
            </html>
        `;

        const { document } = parseHTML(rawHtml);
        const result = extract(document, rawHtml);

        expect(result?.content).toContain('DOM内容');
        expect(result?.content).not.toContain('JS内容');
    });
});
