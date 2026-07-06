FROM nginx:alpine

LABEL maintainer="[Your Name] <your-email@example.com>"
LABEL description="OpticShop 眼镜店小程序项目文档与演示站点"

# 将项目文档与静态资源复制到 nginx 默认目录
COPY README.md /usr/share/nginx/html/README.md
COPY docs/ /usr/share/nginx/html/docs/
COPY LICENSE /usr/share/nginx/html/LICENSE

# 创建自定义首页（将 README 作为默认页面展示）
RUN echo '<!DOCTYPE html><html><head><meta charset="utf-8"><title>OpticShop 项目文档</title><style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;max-width:900px;margin:40px auto;padding:0 20px;line-height:1.6;color:#333;}a{color:#0B1F3A;}img{max-width:100%;}pre{background:#f5f5f5;padding:10px;overflow:auto;}code{background:#f5f5f5;padding:2px 4px;}</style></head><body><div id="content">加载中...</div><script>fetch("README.md").then(r=>r.text()).then(text=>{document.getElementById("content").innerHTML=text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/^(#+ .*)/gm,"<h$1>").replace(/^## (.*)/gm,"<h2>$1</h2>").replace(/^# (.*)/gm,"<h1>$1</h1>").replace(/```([\s\S]*?)```/g,"<pre><code>$1</code></pre>").replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\n/g,"<br>");});</script></body></html>' > /usr/share/nginx/html/index.html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
