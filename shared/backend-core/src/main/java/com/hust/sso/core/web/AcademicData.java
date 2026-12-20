package com.hust.sso.core.web;

import java.time.LocalDate;
import java.util.*;

/** Deterministic read-only data. Only controllers with the relevant role may return records. */
public final class AcademicData {
  private AcademicData() {}
  public record Course(String code, String titleVi, int credits, String classCode,
      String instructor, int progress, List<String> lessons) {
    public String deadline() { return LocalDate.of(2026,12,24).plusDays(COURSES.indexOf(this)).toString(); }
    public Map<String,Object> summary() {
      return Map.of("code",code,"titleVi",titleVi,"credits",credits,"classCode",classCode,
          "semester",TERM,"syntheticInstructor",instructor,"department", "Công nghệ thông tin",
          "syntheticProgressPct",progress,"nextDeadlineLabel",deadline(),"lessons",lessons);
    }
  }
  public static final String TERM = "2026.1";
  public static final List<Course> COURSES = List.of(
      new Course("IT4015","Nhập môn An toàn thông tin",3,"154201","Trần Minh Quang",80,List.of(
          "Tài sản thông tin|Bí mật, toàn vẹn và sẵn sàng là ba mục tiêu độc lập. Phân loại tác động khi bảng điểm mất kết nối và khi điểm bị sửa.",
          "Danh tính và xác thực|Tên tài khoản cho biết ai đang yêu cầu truy cập. Xác thực kiểm tra bằng chứng về danh tính đó. Giải thích vai trò của mỗi bước khi đăng nhập.",
          "Xác thực đa yếu tố|Hai yếu tố nên thuộc các nhóm độc lập, chẳng hạn điều người dùng biết và thiết bị họ sở hữu. So sánh với hai mật khẩu.",
          "Kiểm soát truy cập|Quyền đọc và quyền sửa là hai quyết định riêng. Lập bảng quyền của sinh viên, giảng viên và quản trị viên cho một học phần.",
          "Đặc quyền tối thiểu|Một dịch vụ tra cứu chỉ cần quyền đọc đúng tập dữ liệu. Xác định quyền nào cần thu hồi khi kết thúc học kỳ.",
          "Phiên ứng dụng|Phiên biểu diễn trạng thái sau xác thực. Phân biệt thời gian chờ do không hoạt động với giới hạn tuyệt đối của phiên.",
          "Đăng nhập một lần|Một nhà cung cấp danh tính cho phép nhiều ứng dụng nhận biết cùng người dùng. Vẽ ranh giới giữa phiên chung và phiên riêng từng ứng dụng.",
          "OAuth 2.0|Ủy quyền cho phép ứng dụng truy cập tài nguyên trong phạm vi được cấp. Phân biệt chủ tài nguyên, ứng dụng, máy chủ cấp quyền và API.",
          "OpenID Connect|Lớp định danh bổ sung thông tin xác thực cho OAuth 2.0. Phân biệt đối tượng nhận ID Token với API nhận Access Token.",
          "Đăng xuất và kiểm toán|Thông báo đăng xuất có thể đến từng dịch vụ ở các thời điểm khác nhau. Đề xuất những mốc cần ghi nhận mà không lưu dữ liệu bí mật.")),
      new Course("IT3080","Mạng máy tính",3,"154202","Phạm Lan Anh",65,List.of(
          "Phân tầng|Mỗi tầng đóng gói dữ liệu và cung cấp dịch vụ cho tầng trên. Vẽ hành trình của một yêu cầu web.",
          "Định tuyến|Bảng định tuyến ánh xạ mạng đích tới chặng kế tiếp. So sánh hai đường đi trong mạng trường học.",
          "Dịch vụ tên miền|DNS ánh xạ tên sang bản ghi tài nguyên. Mô tả tác động của thời gian lưu đệm.")),
      new Course("IT3070","Nguyên lý hệ điều hành",3,"154203","Lê Hải Nam",72,List.of(
          "Tiến trình|Hệ điều hành quản lý tài nguyên theo tiến trình. Vẽ vòng đời từ sẵn sàng đến kết thúc.",
          "Lập lịch|Chia lát thời gian giúp các tác vụ tương tác có cơ hội chạy. So sánh thời gian chờ của ba tác vụ.",
          "Bộ nhớ ảo|Địa chỉ ảo được ánh xạ tới khung trang. Minh họa một lần truy cập trang chưa có trong RAM.")),
      new Course("IT4082","Kỹ thuật phần mềm",3,"154204","Đào Minh Hà",57,List.of(
          "Yêu cầu|Tiêu chí chấp nhận biến nhu cầu thành kết quả quan sát được. Viết ví dụ cho chức năng lọc sách.",
          "Thiết kế|Mô-đun nên tách các quyết định dễ thay đổi. Phân chia trách nhiệm của một hệ thống đăng ký.",
          "Kiểm thử|Kiểm thử biên tập trung tại điểm thay đổi hành vi. Chọn dữ liệu mẫu cho giới hạn số tín chỉ.")),
      new Course("IT3090","Cơ sở dữ liệu",3,"154205","Vũ Thu Hương",68,List.of(
          "Mô hình quan hệ|Khóa xác định duy nhất một bản ghi. Phân biệt khóa của sinh viên và khóa lớp học.",
          "Chuẩn hóa|Phụ thuộc hàm giúp phát hiện dữ liệu lặp. Tách tên giảng viên khỏi bảng đăng ký.",
          "Giao dịch|Tính nguyên tử giúp tránh cập nhật dở dang. Minh họa một lần chuyển lớp cần hai thay đổi.")),
      new Course("IT3100","Lập trình hướng đối tượng",3,"154206","Nguyễn Văn An",84,List.of(
          "Đóng gói|Đối tượng giữ dữ liệu và quy tắc cập nhật cùng nhau. Thiết kế lớp biểu diễn một học phần.",
          "Đa hình|Các lớp có thể thực hiện cùng giao diện theo cách khác nhau. So sánh hai cách tính học phí.",
          "Ngoại lệ|Ngoại lệ tách đường xử lý lỗi khỏi kết quả bình thường. Xác định nơi xử lý ngày tháng không hợp lệ.")));

  public static List<Map<String,Object>> schedule() {
    var out = new ArrayList<Map<String,Object>>();
    var days = List.of("Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy");
    for(int i=0;i<9;i++){
      var c=COURSES.get(i%6);
      out.add(Map.of("day",days.get(i%6),"dayIndex",i%6,"timeRange",i<6?"08:00 – 10:15":"13:30 – 15:45",
          "courseCode",c.code(),"courseTitle",c.titleVi(),"roomSynthetic",(i<6?"B":"TH")+(201+i),
          "type",i<6?"Lý thuyết":"Thực hành","classCode",c.classCode(),"lecturer",c.instructor(),"credits",c.credits()));
    }
    return out;
  }

  private static final String[] LETTERS={"F","D","D+","C","C+","B","B+","A","A+"};
  static int band(double score) {
    double[] thresholds={4,5,5.5,6.5,7,8,8.5,9.5};
    int i=0;
    while(i<thresholds.length && score>=thresholds[i]) i++;
    return i;
  }
  static String letter(double score) { return LETTERS[band(score)]; }
  public static List<Map<String,Object>> grades() {
    var out = new ArrayList<Map<String,Object>>();
    // Current assessments are provisional and never included in the completed GPA.
    for(var c:COURSES) out.add(Map.of("code",c.code(),"titleVi",c.titleVi(),"credits",c.credits(),
        "semester",TERM,"midtermSynthetic",8.0,"letterSynthetic","Chưa tổng kết"));
    var titles=List.of("Giải tích I","Đại số","Tin học đại cương","Vật lý I","Tiếng Anh I","Nhập môn ngành",
        "Giải tích II","Toán rời rạc","Kỹ thuật lập trình","Vật lý II","Tiếng Anh II","Logic học",
        "Xác suất thống kê","Cấu trúc dữ liệu","Kiến trúc máy tính","Toán tính","Điện tử số","Tiếng Anh III",
        "Phân tích thuật toán","Nguyên lý máy tính","Lập trình web","Phương pháp nghiên cứu","Giao tiếp kỹ thuật","Đồ án cơ sở");
    for(int i=0;i<titles.size();i++){
      int term=i/6;
      double work=(70+(i*7)%24)/10.0, exam=(60+term*6+(i*11)%20)/10.0;
      double total=Math.round((work*.4+exam*.6)*10)/10.0;
      double points=new double[]{0,1,1.5,2,2.5,3,3.5,4,4}[band(total)];
      out.add(Map.of("code","HP"+(1001+i),"titleVi",titles.get(i),"credits",3,
          "semester",(2024+term/2)+"."+(term%2+1),"midtermSynthetic",work,"finalSynthetic",exam,
          "score",total,"letterSynthetic",letter(total),"points",points));
    }
    return out;
  }
  public static int credits(List<Map<String,Object>> rows) {
    return rows.stream().filter(r->r.get("points") instanceof Double p && p>0).mapToInt(r->(int)r.get("credits")).sum();
  }
  public static double average(List<Map<String,Object>> rows) {
    var completed=rows.stream().filter(r->r.containsKey("points")).toList();
    int total=completed.stream().mapToInt(r->(int)r.get("credits")).sum();
    return total==0?0:Math.round(100*completed.stream().mapToDouble(r->(double)r.get("points")*(int)r.get("credits")).sum()/total)/100.0;
  }
}
