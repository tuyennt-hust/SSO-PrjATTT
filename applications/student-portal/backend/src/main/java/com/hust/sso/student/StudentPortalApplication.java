package com.hust.sso.student;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"com.hust.sso.student", "com.hust.sso.core"})
public class StudentPortalApplication {

  public static void main(String[] args) {
    SpringApplication.run(StudentPortalApplication.class, args);
  }
}
