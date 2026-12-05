# Bộ công nghệ và phiên bản đề xuất

Đối chiếu lại nguồn chính thức ngày **05/12/2026**. Cột xác minh phản ánh thông tin từ nhà phát hành. Phần TV1 có kết quả runtime ghi trong [triển khai](DEPLOYMENT.md).

| Thành phần | Đề xuất cho lab | Đã xác minh từ tài liệu chính thức |
| --- | --- | --- |
| Keycloak | `26.8.2`, ưu tiên image `26.8.2-3`, pin digest khi dựng lab | Bản 26.8.2 đã phát hành, tag `26.8.2-3` dùng bản OpenJDK có bản vá tháng 11. Keycloak liệt kê PostgreSQL 17.x trong cấu hình được hỗ trợ. [Release](https://www.keycloak.org/2026/11/keycloak-2682-released) · [Bản vá image](https://www.keycloak.org/2026/11/java4shell-vulnerability-cve-2026-114938) · [Ma trận](https://www.keycloak.org/server/supported-configurations) |
| PostgreSQL | `17.12`, riêng cho Keycloak | 17.12 là minor được liệt kê của nhánh 17 và nhánh 17 được hỗ trợ đến tháng 11/2029. [Chính sách phiên bản](https://www.postgresql.org/support/versioning/) |
| Java | Eclipse Temurin `21.0.13.1+2` LTS | Adoptium công bố bản này cho nhánh 21. Java 21 nằm trong dải Spring Boot 4.1.3 hỗ trợ. [Temurin](https://adoptium.net/support/) · [Yêu cầu Spring Boot](https://docs.spring.io/spring-boot/4.1/system-requirements.html) |
| Spring Boot và Spring Security | Boot `4.1.3`, Security `7.1.3` theo BOM, Servlet | BOM quản lý Security 7.1.3, tài liệu Servlet có hướng dẫn RP-Initiated Logout, Back-Channel Logout và tùy chỉnh tên cookie khi invalidate. [BOM](https://docs.spring.io/spring-boot/4.1/appendix/dependency-versions/coordinates.html) · [OIDC Logout](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/login/logout.html) |
| Maven | `3.10.2`, ưu tiên Maven Wrapper khi tạo project ở phase sau | Maven đã công bố 3.10.2. Spring Boot yêu cầu Maven 3.6.3 trở lên. [Maven](https://maven.apache.org/download.cgi) · [Yêu cầu Spring Boot](https://docs.spring.io/spring-boot/4.1/system-requirements.html) |
| Node.js và npm | Node.js `24.23.0` LTS, dùng npm kèm Node, khóa dependency khi tạo project | Node 24.23.0 là bản LTS phát hành ngày 30/11/2026. [Node.js](https://nodejs.org/en/blog/release/v24.23.0) |
| React và Vite | React/React DOM `19.3.0`, Vite `8.4.1` | Các bản được công bố, Node 24 thuộc dải engine Vite hướng dẫn. Build thử React/Vite và chọn phiên bản plugin React tương thích khi scaffold. [React](https://react.dev/versions) · [Vite 8.4.1](https://github.com/vitejs/vite/releases/tag/v8.4.1) · [Yêu cầu Vite](https://vite.dev/guide/) |
| Nginx | `1.30.8` stable làm reverse proxy/TLS và phục vụ Visualizer | Nginx liệt kê 1.30.8 ở nhánh stable. [Danh sách bản phát hành Nginx](https://nginx.org/en/download.html) |
| Docker Desktop và Compose | Docker Desktop `4.101.0`, Compose plugin `5.8.1`, Linux containers qua WSL 2 trên Windows | Release notes liệt kê cặp trên, tài liệu Windows có các điều kiện WSL 2/ảo hóa theo nền tảng. [Release notes](https://docs.docker.com/desktop/release-notes/#41010) · [Windows](https://docs.docker.com/desktop/setup/install/windows-install/) |
| Postman, Git/GitHub, Mermaid | Postman Desktop dòng `12.x`, Git `2.x`, GitHub để quản lý phiên bản khi người dùng giao, Mermaid cú pháp flowchart và sequence diagram | Postman có tài liệu dòng 12 và ứng dụng Desktop. Mermaid ghi tài liệu cú pháp dùng trong lab. Chốt build công cụ địa phương và renderer khi chuẩn bị môi trường. [Postman](https://learning.postman.com/docs/getting-started/installation/install-app/) · [Git](https://git-scm.com/downloads) · [Mermaid](https://mermaid.js.org/syntax/sequenceDiagram.html) |

## Môi trường kiểm tra ở 02A

| Hạng mục | Quan sát | Phạm vi sử dụng |
| --- | --- | --- |
| Windows và PowerShell | Windows 11 Home Single Language x64, build 26300, PowerShell 5.1.26100.9818 | TV1. Chạy script bằng `RemoteSigned` cho tiến trình riêng nếu cần. |
| WSL và ảo hóa | WSL 2.4.11.0, mặc định version 2, distro `docker-desktop` đang chạy dưới tài khoản Windows. CIM thấy hypervisor đang hoạt động. Xác minh khả năng chạy bằng Docker Engine Linux. | TV1 đủ điều kiện chạy. Docker công bố yêu cầu WSL tối thiểu 2.1.5. [Docker Windows](https://docs.docker.com/desktop/setup/install/windows-install/). |
| Docker | Desktop 4.101.0.247714, Engine client/server 29.10.1 linux x86_64 ở server, Compose 5.8.1, context `desktop-linux`. | TV1 đã có Docker. Thêm thư mục Docker vào PATH của phiên shell khi thiếu CLI/credential helper. |
| RAM và ổ đĩa | 31,71 GiB RAM, trống 10,52 GiB tại thời điểm đo. Ổ hệ thống trống 15,40 GiB, ổ workspace trống 67,14 GiB trước pull. | TV1 giữ dung lượng cho Docker cache và theo dõi ổ chứa dữ liệu Docker. |
| Cổng | 443, 8443, 8080, 9000 chưa có listener lúc kiểm tra host. 5432 host đã nghe trên IPv4/IPv6. | Gateway chỉ publish loopback 443. PostgreSQL dùng 5432 trong mạng Compose. 8080/9000 của Keycloak và 9443 audit chỉ nội bộ. |
| DNS và TLS | Năm hostname `.test` chưa phân giải trên host khi kiểm tra. Có `keytool`, OpenSSL đi kèm Git và script tạo CA cục bộ. | TV1 dùng smoke check theo hostname với CA riêng. Browser/Java cần cấu hình trust theo phần tích hợp và quyền của người dùng. |
| Git | 2.53.0.windows.2 | Đủ cho cả nhóm. |
| Java và Maven | Java/javac 25.0.2, có `keytool`. Chưa thấy `mvn` trên PATH. Java trong image Keycloak là Red Hat OpenJDK 21.0.13.1+2. | TV1 chạy image. TV2 chọn Temurin 21 theo chuẩn nhóm, dùng Maven Wrapper hoặc Maven 3.10.2. |
| Node và npm | Node 20.18.0, npm 10.8.2. Node hiện tại chạy smoke check độc lập, thấp hơn mức Vite yêu cầu cho nhánh 20. | TV2/TV3 dùng Node 24.23.0 LTS cho Vite. |

### Cài đặt theo vai trò nếu cần

- TV1 đã có Docker Desktop/WSL. Nếu kiểm tra trên máy khác, cài WSL theo hướng dẫn Windows, kiểm `wsl --version` và cập nhật bằng `wsl --update` khi cần. Tải Docker Desktop cho Windows, chọn WSL 2 và Linux containers, rồi kiểm `docker version` và `docker compose version`. [Microsoft WSL](https://learn.microsoft.com/en-us/windows/wsl/install) · [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/).
- TV2 tải Temurin Windows x64 JDK 21, đặt `JAVA_HOME` tới thư mục JDK mới và ưu tiên bin của JDK này khi build. Dùng Maven Wrapper khi module có wrapper; nếu cần Maven riêng, giải nén bản 3.10.2 và thêm `bin` vào PATH. Kiểm `java -version`, `javac -version`, `mvn -version` hoặc `mvnw.cmd -version`. [Temurin](https://adoptium.net/support/) · [Maven](https://maven.apache.org/download.cgi).
- TV2/TV3 tải Node 24.23.0 LTS Windows x64, kiểm `node --version` và `npm.cmd --version` trong terminal mới. TV3 có thể dùng Postman Desktop v12 cho test API sau khi TV2 bàn giao. [Node.js](https://nodejs.org/en/blog/release/v24.23.0) · [Postman](https://learning.postman.com/docs/getting-started/installation/install-app/).

## Môi trường kiểm tra ở 02B

Máy TV1 chạy Temurin 17.0.21.1 với `javac` và `keytool`, Node 24.23.0, npm 11.21.3, Docker Engine 29.10.1 và Compose 5.8.1. Smoke HTTPS Java đã chạy trên Temurin 17. Chuẩn build BFF là Temurin 21. JDK 21 và Maven chưa xác minh trên PATH của phiên này. [Kết quả kiểm chứng](DEPLOYMENT.md#kết-quả-02b-ngày-05122026)
