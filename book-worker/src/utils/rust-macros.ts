// 正文中需要保留感叹号的 Rust 宏名。添加名称时省略末尾的 !。
export const rustMacroNames: ReadonlySet<string> = new Set([
	"assert", "assert_eq", "assert_ne",
	"debug_assert", "debug_assert_eq", "debug_assert_ne",
	"cfg", "column", "compile_error", "concat", "dbg",
	"env", "eprint", "eprintln", "file", "format", "format_args",
	"include", "include_bytes", "include_str", "line", "matches",
	"module_path", "option_env", "panic", "print", "println",
	"stringify", "thread_local", "todo", "unimplemented",
	"unreachable", "vec", "write", "writeln",
]);
