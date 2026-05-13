# local-photo-merge

一个以隐私保护为核心的本地照片旋转、排序、合并工具。

## 效果图

![local-photo-merge 使用效果图](./demo.png)

## 照片不上传，真正离线可用

`local-photo-merge` 专门用于处理身份证明、证件照、户口本、出生证明等敏感个人照片。所有图片读取、旋转、预览、合并、压缩和导出都在你的浏览器本机完成。

- 不上传照片到服务器
- 不需要后端服务
- 不保存用户图片
- 不调用图片处理 API
- 不把照片发送给第三方
- 不需要联网

所有能力都放在 `local-photo-merge.html` 这个页面里。打开页面后，不需要联网也可以选择照片、预览、合并和导出。

## 功能

- 多张照片本地选择
- 单张照片顺时针 / 逆时针 90 度旋转
- 拖拽调整照片合并顺序
- 实时预览合并结果
- 合并布局选择：自动网格、横排、竖排、2 列、3 列
- 自定义图片间距
- 自定义背景色，默认白色
- 设置生成文件最大 MB
- 导出 JPG 图片

## 使用方式

直接使用：打开下面的地址，就可以直接处理照片：

[https://share.wiseturtles.com/local-photo-merge.html](https://share.wiseturtles.com/local-photo-merge.html)

如果希望完全离线使用，也可以通过下面两个地址下载 `local-photo-merge.html` 到电脑，之后用浏览器打开这个文件。文件下载到电脑后，处理照片时不需要联网，照片也不会上传到任何地方。

### GitHub 原始文件下载到本地：

[https://raw.githubusercontent.com/crazygit/local-photo-merge/main/local-photo-merge.html](https://raw.githubusercontent.com/crazygit/local-photo-merge/main/local-photo-merge.html)

### CDN下载地址

如果在大陆网络环境下访问 GitHub 原始文件较慢，可以尝试下面的 GitHub 代理 CDN 下载到本地：

[https://gh-proxy.com/https://raw.githubusercontent.com/crazygit/local-photo-merge/main/local-photo-merge.html](https://gh-proxy.com/https://raw.githubusercontent.com/crazygit/local-photo-merge/main/local-photo-merge.html)

## 使用步骤：

1. 点击“选择照片”，选择一张或多张图片。
2. 按需旋转单张照片。
3. 拖拽照片列表调整顺序。
4. 设置布局、间距、背景色和“生成文件最大MB”。
5. 查看右侧实时预览。
6. 点击“生成合并图”，浏览器会自动下载 JPG。

## 技术说明

- 单文件 HTML 应用，无构建步骤。
- 图片处理使用浏览器原生 File、Image、Canvas、Blob API。
- JPG 压缩使用 `canvas.toBlob("image/jpeg", quality)`。
- 拖拽排序使用已内嵌的 SortableJS。
- 测试使用 Node.js 内置 `node:test`。

运行测试：

```bash
node --test local-photo-merge.test.mjs
```

## 隐私边界

这个工具的隐私承诺基于浏览器本地处理：

- 选择的图片只存在于当前浏览器页面内存中。
- 刷新或关闭页面后，已选择图片不会被页面保留。
- 导出的 JPG 由浏览器本地生成。
- 项目没有后端代码，也没有上传入口。
- 页面依赖已经内嵌，不需要访问外部网络。

## 适用场景

- 多张证件材料合并成一张图
- 户口本、出生证明、证明材料拍照整理
- 需要控制 JPG 文件大小的表单上传前处理
- 不希望把个人照片上传到在线图片工具的场景
