from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from xml.sax.saxutils import escape

ROOT=Path('E:/EZOps'); TEMP=Path('C:/Users/hongbin/AppData/Local/Temp')
OUT=ROOT/'output/pdf/EZOps_PostgreSQL图文安装手册.pdf'
pdfmetrics.registerFont(TTFont('CN','C:/Windows/Fonts/msyh.ttc'))
pdfmetrics.registerFont(TTFont('CNB','C:/Windows/Fonts/msyhbd.ttc'))
c=canvas.Canvas(str(OUT),pagesize=(595.28,841.89))
c.setTitle('EZOps PostgreSQL 数据库图文安装手册'); c.setAuthor('EZOps')
style=ParagraphStyle('body',fontName='CN',fontSize=10.5,leading=17,wordWrap='CJK',textColor='#23313D')
y=0; page=0
def new(title):
 global y,page
 if page: c.showPage()
 page+=1; y=777
 c.setFont('CN',8); c.setFillColorRGB(.35,.4,.45); c.drawString(42,810,'EZOps  /  Windows 本机安装指南')
 c.drawRightString(553,26,str(page))
 c.setFont('CNB',19); c.setFillColorRGB(0,0,0); c.drawString(42,y,title); y-=33
def p(text):
 global y
 obj=Paragraph(escape(text).replace('\n','<br/>'),style); w,h=obj.wrap(511,700)
 if y-h<48: raise Exception(('Overflow',page,text))
 obj.drawOn(c,42,y-h); y-=h+8
def link(label,url):
 global y
 p(label)
 obj=Paragraph('<link href="'+url+'" color="#165A8C">'+escape(url)+'</link>',ParagraphStyle('url',parent=style,fontSize=9))
 w,h=obj.wrap(511,700); obj.drawOn(c,42,y-h); y-=h+12
def pic(id,caption,maxh=260):
 global y
 path=TEMP/('codex-clipboard-'+id+'.png')
 im=ImageReader(str(path)); iw,ih=im.getSize(); scale=min(511/iw,maxh/ih)
 w,h=iw*scale,ih*scale
 if y-h-28<45: raise Exception(('Image overflow',page,caption,y,h))
 c.drawImage(im,42+(511-w)/2,y-h,width=w,height=h); y-=h+7
 old=style.fontSize; style.fontSize=9; p(caption); style.fontSize=old
def sub(text):
 global y
 y-=10
 c.setFont('CNB',12); c.setFillColorRGB(0,0,0); c.drawString(42,y,text); y-=16

new('PostgreSQL 数据库图文安装手册')
p('适用项目 EZOps 能源智维助手    整理日期 2026年11月28日')
p('本手册面向首次安装数据库的 Windows 用户。按照截图完成 PostgreSQL、pgAdmin、项目专用账号和开发数据库的配置，并验证 EZOps 后端能够连接数据库。')
sub('完成后的目标')
p('数据库服务在本机运行；使用 ezops_app 账号访问 ezops_dev 数据库；后端连接检查返回 connected。当前只完成连接，业务数据表与聊天、报告持久化尚未实现。')
sub('先认识三个名称')
p('PostgreSQL：负责保存和查询数据的数据库软件。pgAdmin：通过鼠标操作管理数据库的图形工具。EZOps 后端：连接数据库并向网页提供接口的程序。')
p('访问关系：网页 → NestJS 后端 → PostgreSQL。数据库密码只放在后端配置中。')
sub('本次安装记录')
p('PostgreSQL 19.0；pgAdmin 4 v9.19；安装目录 E:\\PostgreSQL\\19；数据目录 E:\\PostgreSQL\\19\\data；地址 127.0.0.1；端口 5432。版本随官方下载页面更新，截图用于识别操作位置。')
sub('阅读导航')
p('第2页 下载 PostgreSQL    第3至7页 数据库安装\n第8页 安装异常处理    第9至10页 pgAdmin 下载与安装\n第11至12页 连接数据库    第13页 创建项目账号\n第14页 创建项目数据库    第15页 配置项目\n第16页 验证连接    第17页 常见问题和完成清单')
link('PostgreSQL 免费开源，个人与商业用途均可免费使用。服务器租赁与托管服务另行计费。官方许可说明：','https://www.postgresql.org/about/licence/')

new('01 下载 PostgreSQL')
link('首先打开 PostgreSQL 官方 Windows 下载页面，点击下载安装程序入口：','https://www.postgresql.org/download/windows/')
link('官方入口跳转到 EDB 安装包页面：','https://www.enterprisedb.com/downloads/postgres-postgresql-downloads')
p('选择 Windows x86-64 列。本次选择 PostgreSQL 19.0 对应的下载按钮。下载完成后双击安装包，按提示开始安装。')
pic('d9ffc8ba-73b9-4bbe-892f-13abdbef92b8','图1 选择 Windows x86-64 安装包',330)
p('EDB 是安装包提供方。这里下载的是 PostgreSQL；不需要购买额外商业服务，也不要下载与当前任务无关的企业产品。')

new('02 选择软件和数据存放位置')
p('Installation Directory 是软件安装位置。可以使用默认 C 盘目录，也可以改成 E:\\PostgreSQL\\19。不要放进 E:\\EZOps 项目文件夹。')
pic('ad111516-03f1-4250-89ac-d62cd8bdcebd','图2 软件安装目录可以修改，本次最终使用 E 盘',215)
p('后续的 Data Directory 是数据库实际数据存放位置。本次保持 E:\\PostgreSQL\\19\\data。软件目录与数据目录含义不同；安装后不要手工移动或删除数据目录。')
pic('20284e3b-e2c6-46d2-b0ba-ac29d20e0edd','图3 数据目录确认后点击 Next',215)

new('03 选择安装组件')
p('在 Select Components 页面，保留 PostgreSQL Server 和 Command Line Tools，取消 Stack Builder，然后点击 Next。该页面在数据目录选择之前出现。')
pic('c57ae68c-8ed6-4931-aba2-881303b436f9','图4 截图为初始勾选状态，请取消中间的 Stack Builder',310)
sub('每个组件的作用')
p('PostgreSQL Server：数据库本体，必须保留。')
p('Command Line Tools：连接检查、数据库管理和备份等命令行工具，保留。')
p('Stack Builder：下载额外驱动和扩展的工具，当前不需要。以后有需要可以再安装。项目所需的 Node.js 数据库驱动通过项目依赖安装。')
p('本次安装包没有在此列出 pgAdmin，而是在安装后段询问是否自动下载安装。如果你的版本在此提供 pgAdmin，也可以勾选。')

new('04 设置管理员密码和端口')
p('Password 页面为数据库超级管理员 postgres 设置新密码。不是 Windows 登录密码，也不是项目账号 ezops_app 的密码。两次输入相同密码，并妥善保存。')
pic('8b7ad6da-0230-4eb9-b72e-a4baf8f36b23','图5 Password 和 Retype password 填相同内容',215)
p('Port 页面保持 5432。端口相当于服务的门牌号；后端将通过 127.0.0.1:5432 访问数据库。如果提示已占用，先检查已有服务，不要直接结束未知进程。')
pic('3f2716d2-091b-41ca-a179-eeeb739343d6','图6 默认端口为 5432',215)

new('05 确认区域和安装配置')
p('Advanced Options 的 Locale 保持 DEFAULT，然后点击 Next。它影响排序等区域规则，不需要为了存中文特意选择 Chinese。')
pic('b10f2762-c52a-47c4-9722-686389de0718','图7 区域设置保持默认',215)
p('核对汇总页：软件目录 E:\\PostgreSQL\\19，数据目录 E:\\PostgreSQL\\19\\data，端口 5432，管理员 postgres。其余保持默认，继续 Next 开始安装。')
pic('2480d3e7-a5d7-4e9f-8912-5b4f85081a69','图8 安装前配置汇总',215)

new('06 完成 PostgreSQL 安装')
p('安装过程中可能询问是否自动下载并安装 pgAdmin 4。希望自动安装时点击 Yes。若自动安装失败，按下一页说明处理。')
pic('c17e5da2-221c-4ca4-a65c-0c00129a51dc','图9 本次出现的 pgAdmin 安装失败提示',240)
p('出现 Completing the PostgreSQL Setup Wizard 页面后，点击 Finish。即使 pgAdmin 自动安装失败，也不代表数据库本体失败，需要单独检查数据库服务。')
pic('97d29c4f-ccbc-4a4e-99aa-9947567a94e0','图10 PostgreSQL 安装完成',240)

new('07 处理 pgAdmin 自动安装失败')
p('本次遇到 install-pgadmin.bat 执行错误，随后提示 pgAdmin 4 installation failed。这表示图形管理工具未能自动装好；不要因此直接卸载 PostgreSQL。')
pic('58b2c7de-484e-4f07-8c80-def5e82f21b2','图11 自动安装脚本失败的示例',280)
sub('处理顺序')
p('1. 点击错误提示的 OK，继续结束 PostgreSQL 安装。\n2. 检查 PostgreSQL 服务和端口。\n3. 从 pgAdmin 官方页面单独下载安装包。\n4. 安装图形工具后连接已经运行的数据库。')
sub('检查本机服务')
p('按 Win + R，输入 services.msc，找到 postgresql-x64-19，确认状态为正在运行、启动类型为自动。不要修改不相关服务。')
p('也可以打开 PowerShell，运行下面的只读检查命令：')
p('& "E:\\PostgreSQL\\19\\bin\\pg_isready.exe" -h 127.0.0.1 -p 5432')
p('看到 accepting connections 表示服务接受连接，但还不能证明项目账号和密码正确。本次已确认服务 Running、启动方式 Automatic、端口接受连接。')

new('08 单独下载 pgAdmin')
link('打开官方 Windows 下载页，点击版本链接。本次为 pgAdmin 4 v9.19：','https://www.pgadmin.org/download/pgadmin-4-windows/')
pic('8878a31a-9d21-4c0e-b413-0182a638d72c','图12 点击版本链接进入文件列表',220)
p('进入文件列表后，点击 pgadmin4-9.19-x64.exe，约 219.7 MB。CURRENT_MAINTAINER 是维护者信息，无需下载。')
pic('2414b604-95e6-4110-a2c9-3dce5f28aec1','图13 下载 exe 安装文件',220)

new('09 安装并打开 pgAdmin')
p('双击安装包，选择 Install for me only，仅为当前 Windows 用户安装。若出现许可协议页，阅读并接受后继续。')
pic('679e79f6-81e8-4fa7-b51d-84600c0d1440','图14 选择仅为当前用户安装',160)
p('安装目录可保持默认，或改成 E:\\pgAdmin4；至少预留安装器提示的空间。它是管理工具的位置，不是数据库数据目录。')
pic('d5128797-9f88-4b1d-8d7a-fede046b0d81','图15 选择 pgAdmin 软件位置',220)
p('开始菜单文件夹保持 pgAdmin 4，不勾选 Don’t create a Start Menu folder。点击 Next、Install，等待完成后点击 Finish。')
p('在 Windows 开始菜单搜索 pgAdmin 4 并打开。首次启动可能稍慢。如果要求设置 Master Password，它用于保护 pgAdmin 保存的密码，与数据库管理员密码用途不同。')

new('10 注册本机数据库连接')
p('pgAdmin 打开后，点击首页 Add New Server。这里的 Server 是连接配置，不会重新安装数据库。')
pic('41dbb984-6a00-46fe-9c8d-93bf093b3253','图16 点击 Add New Server',280)
sub('General 页填写')
p('Name 填“本机 PostgreSQL”。这是连接显示名称，可以自定义。Connect now 保持开启，其余保持默认。然后切换到 Connection 页。')
p('如果此时出现 Either Host name or Service must be specified，只是在提醒尚未填写服务器地址，继续填写 Connection 即可。')
p('左侧可能同时出现自动注册的 PostgreSQL 19 和手工添加的本机 PostgreSQL。这不一定表示安装了两套数据库；本手册统一使用本机 PostgreSQL 连接。')

new('11 填写连接信息')
p('Connection 页按以下内容填写，密码使用安装 PostgreSQL 时设置的 postgres 管理员密码。')
p('Host name/address：127.0.0.1\nPort：5432\nMaintenance database：postgres\nUsername：postgres\nPassword：自行输入管理员密码')
pic('6e76e0ed-4982-4eb7-8260-4a962e77f6d1','图17 Connection 页填写示例，密码保持隐藏',310)
p('Kerberos authentication 保持关闭；Role 留空。Save password 可选，开启后方便下次连接。点击 Save。')
p('成功后窗口关闭，左侧显示本机 PostgreSQL。点击前面的小箭头展开，可以看到 Databases、Login/Group Roles 等节点。若提示密码错误，核对账号 postgres 和安装时设置的密码。')

new('12 创建项目专用账号')
p('展开本机 PostgreSQL，右键 Login/Group Roles → Create → Login/Group Role。')
p('General 页：Name 填 ezops_app。Definition 页：Password 设置一个项目专用密码并保存；Account expires 留空；Connection limit 保持 -1。不要把密码发送到聊天或放进文档。')
pic('3ef51c32-b0d7-4052-bb31-de38c6d438c6','图18 Privileges 页的权限设置',300)
p('Privileges 页：Can login 开启；Inherit rights from the parent roles 保持默认开启。Superuser、Create roles、Create databases、复制与备份、Bypass RLS 均保持关闭。')
p('点击 Save。左侧角色列表出现 ezops_app，说明账号已创建。其他 pg_ 开头的内置角色保持原样。')
p('postgres 用于本机数据库管理；ezops_app 用于项目连接。当前开发库会交给 ezops_app 管理；生产环境再按部署要求细分权限。')

new('13 创建 EZOps 开发数据库')
p('右键本机 PostgreSQL 下的 Databases → Create → Database。Database 填 ezops_dev；Owner 下拉选择 ezops_app；OID、Comment 留空，其余保持默认，点击 Save。')
pic('9e8c9cec-a869-42a5-b540-723cfd8c5c01','图19 数据库名和所有者填写正确后保存',270)
p('展开 Databases，看到 ezops_dev 就说明创建成功。下面的 Schemas 等是数据库结构节点，不用逐个设置，也不需要手动建业务表。')
pic('e6ab8fae-1fef-4ec7-b8e4-157803a6ff01','图20 创建成功后的数据库结构',230)

new('14 配置 EZOps 后端连接')
p('用代码编辑器打开 E:\\EZOps\\backend\\.env。保留原有模型配置，在末尾添加以下内容，替换项目账号密码后保存。以下仅为配置示例，不含真实密码。')
for line in ['# 本机 PostgreSQL 数据库','DB_HOST=127.0.0.1','DB_PORT=5432','DB_NAME=ezops_dev','DB_USER=ezops_app','DB_PASSWORD="替换为你设置的项目账号密码"']:
 p(line)
sub('填写时注意')
p('这里使用 ezops_app 的密码，不是 postgres 管理员密码。通常保留英文双引号；如果密码本身含双引号，应按 dotenv 语法选用合适的引号，避免直接破坏配置格式。')
p('不要在变量名或等号中使用中文全角字符。不要修改现有模型密钥。backend/.env 已被 Git 忽略，不应提交或随截图分享；可分享的配置模板是 backend/.env.example。')
sub('后端代码需要同时支持这些配置')
p('仅添加 .env 内容不会自动实现数据库连接。本次已安装 pg 驱动及其类型声明，新增 DatabaseModule、连接配置校验、连接池与只读检查接口。')
p('DB_NAME 非空时默认启用数据库连接；DB_ENABLED=false 可显式关闭，供隔离测试使用。修改配置后重启后端。连接配置与代码都完成后，按下一页验证。')
sub('当前边界')
p('数据库中还没有设备、告警、聊天和报告业务表。当前页面仍读取模拟告警，会话仍在浏览器内存中。TypeORM 和数据库迁移尚未引入，下一阶段再实现业务持久化。')

new('15 验证数据库连接')
p('打开 PowerShell，进入项目根目录后执行：')
p('cd E:\\EZOps')
p('.\\backend.cmd run db:check')
p('命令会先构建后端，再读取本地配置执行 SELECT 1。它不创建表、不写入业务数据，也不会调用模型服务。成功时应看到：')
p('{"status":"ok","database":"connected"}')
sub('通过浏览器检查')
p('启动或重启后端：在项目根目录运行 .\\backend.cmd。保持终端运行，再打开下面的地址：')
link('数据库连接检查地址','http://127.0.0.1:3000/api/health/database')
p('成功返回同样的 connected 结果。未启用或连接失败返回 HTTP 503。原来的 /api/health 只检查应用存活，不能替代数据库连接检查。')
sub('本次已经验证的结果')
p('PostgreSQL 服务正在运行，自动启动；127.0.0.1:5432 接受连接。EZOps 后端使用本地配置连接成功，返回 connected。后端构建与六项测试通过。')
p('自动测试显式关闭真实数据库连接，并测试配置校验和错误处理；真实数据库连接由 db:check 单独验证。测试通过不代表业务数据已经入库。')
sub('日常使用')
p('PostgreSQL 作为 Windows 服务运行，不需要一直打开 pgAdmin。pgAdmin 只是管理界面。数据库运行时，开发后端和前端仍需分别启动；关闭前端或后端终端不会自动卸载数据库。')

new('16 常见问题和完成清单')
sub('遇到问题先按现象检查')
p('pgAdmin 安装失败：结束 PostgreSQL 安装，确认数据库服务正常，再从官网单独安装 pgAdmin。无需立即重装数据库。')
p('连接被拒绝或 no response：检查 PostgreSQL 服务是否运行，地址是否为 127.0.0.1，端口是否为 5432。先恢复服务，再检查账号密码。')
p('password authentication failed：核对连接使用的账号。pgAdmin 管理连接使用 postgres；EZOps 使用 ezops_app，两者密码可能不同。')
p('database does not exist：确认数据库名为 ezops_dev，且在当前本机服务中确实已创建。')
p('权限不足：确认 ezops_dev 的 Owner 是 ezops_app，且角色 Can login 已开启。不要为了绕过错误直接把项目账号设成 Superuser。')
p('db:check 命令不存在：当前代码版本未包含连接改造，需先更新项目代码。Node.js 未安装的提示：按项目 .nvmrc 安装指定版本，本项目脚本当前使用 24.17.0。')
sub('完成清单')
p('□ PostgreSQL 安装完成，服务运行\n□ pgAdmin 可以连接本机数据库\n□ ezops_app 已创建且允许登录\n□ ezops_dev 已创建且 Owner 为 ezops_app\n□ backend/.env 填写并保存\n□ db:check 返回 connected')
sub('下一步')
p('由迁移脚本创建设备和告警表，导入模拟告警，再接入聊天及报告保存。验收目标是重启后数据仍在、刷新后能恢复会话。不要手工修改 PostgreSQL 数据目录中的文件。')
p('本手册记录本地开发环境。未来部署服务器时，需要另行配置生产数据库、网络访问、TLS、备份和应用权限。')
c.save(); print(str(OUT)); print('pages',page)
