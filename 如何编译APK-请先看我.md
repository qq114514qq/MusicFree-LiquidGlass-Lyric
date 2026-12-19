# 如何把这份源码编译成可安装的 APK

这份源码已经完成了「液态玻璃按钮/底栏」和「逐字扫光歌词」的改造，并通过了 TypeScript 与 ESLint 静态检查。
本环境（云端沙箱）到 Google/Maven 官方源的 TLS 握手会中断，原生库（Skia/Reanimated）编译又极易被会话超时打断，
所以**不在此环境继续死磕编译**。下面给你两种在你自己环境编译的办法，任选其一。

---

## 方案 A：GitHub Actions 云端编译（最省事，推荐）

不需要本地装 Android SDK，把源码传到 GitHub 就能自动出 APK。

1. 在 GitHub 新建一个空仓库（例如 `MusicFree-glass`）。
2. 把本压缩包里的全部文件传到该仓库（用网页上传，或 `git init && git add . && git commit && git push`）。
   > 注意：压缩包里不含 `node_modules`（太大），GitHub Actions 会自动 `npm ci` 安装。
3. 我已经放好了 `.github/workflows/build-apk.yml`。代码 push 后，进入仓库的 **Actions** 标签页，
   会看到名为 `Build MusicFree APK` 的任务正在运行。
4. 任务跑完（约 10–20 分钟）后，在任务详情页底部的 **Artifacts** 区域下载 `MusicFree-APK`，
   解压得到 `app-debug.apk`，传到手机安装即可。

> 该工作流只编译 `arm64-v8a` 架构，覆盖绝大多数现代安卓手机，速度更快。
> 如需兼容 32 位老机型，把 yml 里的 `-PreactNativeArchitectures=arm64-v8a` 删掉即可（会更慢）。

---

## 方案 B：自己电脑本地编译

### 前置条件
- JDK 17
- Android Studio / Android SDK（Platform 37、Build-Tools 37.0.0、NDK 27.1.12297006、CMake 3.31.6）
- Node 22+
- 能正常访问 npm / Google Maven（国内建议配置阿里云镜像）

### 步骤
```bash
# 1. 进入项目根目录
cd MusicFree

# 2. 安装 JS 依赖
npm install

# 3. 配置 SDK 路径：新建 android/local.properties，写入你的 SDK 目录
#    sdk.dir=/你的/Android/Sdk 路径

# 4. 编译（工作目录 android/）
cd android
./gradlew assembleDebug -PbundleInDebug=true
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`

### 关键参数说明
- `-PbundleInDebug=true`：debug 变体默认不打包 JS，必须加这个参数才能生成独立可安装的包。
- 如果只想快速出包：追加 `-PreactNativeArchitectures=arm64-v8a`。

### 常见坑
1. **SDK license 未接受**：先跑一次 `sdkmanager --licenses` 全部同意。
2. **依赖下载失败（国内）**：在 `android/build.gradle` 和 `settings.gradle` 的 repositories 里，
   把 `google()`、`mavenCentral()` 前面加上阿里云镜像：
   ```groovy
   maven { url 'https://maven.aliyun.com/repository/google' }
   maven { url 'https://maven.aliyun.com/repository/public' }
   ```
3. **CMake 版本不对**：确保装的是 3.31.6（本项目 app 用），部分三方库可能还要 3.22.1，用 SDK Manager 装上即可。
4. **Gradle JDK 版本**：用 JDK 17，Gradle 9.x 不认更高版本的部分配置。

---

## 关于 `app-debug.apk` 的安装
- debug 包使用系统默认 debug 签名，可以直接安装。
- 首次安装如提示「未知来源」，在设置里允许该来源即可。
- 这是调试版本，体积偏大（约 100MB+），但功能完整。想要更小的正式包可改用
  `assembleRelease`，但需要先配置 `android/keystore.properties` 签名文件。
