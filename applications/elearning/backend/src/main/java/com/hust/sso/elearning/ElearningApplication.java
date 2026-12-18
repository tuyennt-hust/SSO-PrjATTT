package com.hust.sso.elearning;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"com.hust.sso.elearning", "com.hust.sso.core"})
public class ElearningApplication {

  public static void main(String[] args) {
    SpringApplication.run(ElearningApplication.class, args);
  }
}
