# 光场 · 交互输入

- design.svg 是可编辑页面稿。深色展厅、紫色焦点、双列宽幅光绘。详情与大图分层，焦点必须有明确轮廓。封面原件见 images/，画布 720×510，每个编号对应一幅 SVG。系统字体由浏览器提供。
- catalog.json 包含作品名、署名和 projects。id 取 L01 至 L06，name、en 为显示名称，year 为创作年份，role 取 光效设计 创意编程，medium 取 装置 现场，description 为详情，image 以 input 为相对根目录。所有编号区分大小写。
- api.json 用 revision 表示请求先后，值越大越新。ids 是有序编号数组，error 为失败字段。输入响应只作本地接口契约示例，运行版在内存中模拟延迟和过滤，不需要服务器接口。
- events.json 是按发生顺序排列的 [动作, 参数] 数组。add、remove、up 操作单个作品。clear 清空队列。filter 按职责、媒介、关键词传三个字符串。第六步故意使用未知编号。detail 接收可见作品编号。zoom 只在打开详情后生效。escape 每次仅关顶层，focus 为当前控件的 DOM 编号，depth 为打开层数。
- routes.svg 给出页面层级与异常恢复路径。路由切换保留本标签页内容，关闭标签页即可重新开始。
