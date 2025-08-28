// hello.cpp - RODI 2단계 C++ Native Addon 구현 (3단계에서도 동일)
#include "hello.h"
#include <iostream>
#include <vector>
#include <sstream>

/**
 * 기본 Hello World 함수
 * JavaScript에서 addon.hello() 로 호출
 */
Napi::String Hello(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    // 간단한 로그 출력 (디버깅용)
    std::cout << "[C++] Hello 함수가 호출되었습니다." << std::endl;
    
    return Napi::String::New(env, "Hello from C++! RODI 2-3단계 성공!");
}

/**
 * Node.js 버전 정보를 C++에서 반환
 * JavaScript에서 addon.getNodeVersion() 로 호출
 */
Napi::String GetNodeVersion(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    // Node.js 버전 정보를 가져올 수 있는 방법은 제한적이므로
    // 컴파일 시점의 버전 정보를 반환
    std::string version = "Node.js version from C++: ";
    version += NODE_VERSION_STRING; // Node.js 버전 매크로
    
    return Napi::String::New(env, version);
}

/**
 * 두 숫자를 더하는 함수 (JavaScript → C++ 데이터 전달 예제)
 * JavaScript에서 addon.add(42, 58) 로 호출
 */
Napi::Number Add(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    // 인자 개수 확인
    if (info.Length() < 2) {
        Napi::TypeError::New(env, "두 개의 숫자 인자가 필요합니다").ThrowAsJavaScriptException();
        return Napi::Number::New(env, 0);
    }
    
    // 인자 타입 확인
    if (!info[0].IsNumber() || !info[1].IsNumber()) {
        Napi::TypeError::New(env, "인자는 숫자여야 합니다").ThrowAsJavaScriptException();
        return Napi::Number::New(env, 0);
    }
    
    // JavaScript 값을 C++ 값으로 변환
    double a = info[0].As<Napi::Number>().DoubleValue();
    double b = info[1].As<Napi::Number>().DoubleValue();
    
    // 계산 수행
    double result = a + b;
    
    // 디버그 출력
    std::cout << "[C++] 계산: " << a << " + " << b << " = " << result << std::endl;
    
    // C++ 값을 JavaScript 값으로 변환하여 반환
    return Napi::Number::New(env, result);
}

/**
 * JavaScript 객체를 생성하여 반환 (C++ → JavaScript 객체 전달 예제)
 * JavaScript에서 addon.createPoint(10, 20) 로 호출
 */
Napi::Object CreatePoint(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    // 기본값 설정
    double x = 0.0, y = 0.0;
    
    // 인자가 제공되었으면 사용
    if (info.Length() >= 2) {
        if (info[0].IsNumber()) x = info[0].As<Napi::Number>().DoubleValue();
        if (info[1].IsNumber()) y = info[1].As<Napi::Number>().DoubleValue();
    }
    
    // JavaScript 객체 생성
    Napi::Object point = Napi::Object::New(env);
    point.Set("x", Napi::Number::New(env, x));
    point.Set("y", Napi::Number::New(env, y));
    point.Set("type", Napi::String::New(env, "Point"));
    
    // 현재 시간 추가 (C++에서 생성되었음을 증명)
    auto now = std::time(nullptr);
    point.Set("created_at", Napi::Number::New(env, static_cast<double>(now)));
    
    std::cout << "[C++] Point 객체 생성: (" << x << ", " << y << ")" << std::endl;
    
    return point;
}

/**
 * JavaScript 배열을 처리하는 함수 (복합 데이터 타입 처리 예제)
 * JavaScript에서 addon.processArray([1, 2, 3, 4, 5]) 로 호출
 */
Napi::Value ProcessArray(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (info.Length() < 1 || !info[0].IsArray()) {
        Napi::TypeError::New(env, "배열 인자가 필요합니다").ThrowAsJavaScriptException();
        return env.Null();
    }
    
    Napi::Array inputArray = info[0].As<Napi::Array>();
    uint32_t length = inputArray.Length();
    
    // C++ 벡터로 변환하여 처리
    std::vector<double> numbers;
    for (uint32_t i = 0; i < length; i++) {
        Napi::Value element = inputArray.Get(i);
        if (element.IsNumber()) {
            numbers.push_back(element.As<Napi::Number>().DoubleValue());
        }
    }
    
    // 간단한 통계 계산
    if (numbers.empty()) {
        return env.Null();
    }
    
    double sum = 0;
    double min = numbers[0];
    double max = numbers[0];
    
    for (double num : numbers) {
        sum += num;
        if (num < min) min = num;
        if (num > max) max = num;
    }
    
    double average = sum / numbers.size();
    
    // 결과 객체 생성
    Napi::Object result = Napi::Object::New(env);
    result.Set("count", Napi::Number::New(env, numbers.size()));
    result.Set("sum", Napi::Number::New(env, sum));
    result.Set("average", Napi::Number::New(env, average));
    result.Set("min", Napi::Number::New(env, min));
    result.Set("max", Napi::Number::New(env, max));
    
    std::cout << "[C++] 배열 처리 완료: " << numbers.size() << "개 요소" << std::endl;
    
    return result;
}

/**
 * 모듈 초기화 함수
 * C++ 함수들을 JavaScript에서 사용할 수 있도록 등록
 */
Napi::Object Init(Napi::Env env, Napi::Object exports) {
    std::cout << "[C++] RODI 2-3단계 Native Addon 초기화 중..." << std::endl;
    
    // C++ 함수들을 JavaScript 모듈에 등록
    exports.Set(Napi::String::New(env, "hello"), 
                Napi::Function::New(env, Hello));
    
    exports.Set(Napi::String::New(env, "getNodeVersion"), 
                Napi::Function::New(env, GetNodeVersion));
    
    exports.Set(Napi::String::New(env, "add"), 
                Napi::Function::New(env, Add));
    
    exports.Set(Napi::String::New(env, "createPoint"), 
                Napi::Function::New(env, CreatePoint));
    
    exports.Set(Napi::String::New(env, "processArray"), 
                Napi::Function::New(env, ProcessArray));
    
    // 모듈 메타 정보 추가
    exports.Set(Napi::String::New(env, "version"), 
                Napi::String::New(env, "3.0.0"));
    
    exports.Set(Napi::String::New(env, "stage"), 
                Napi::String::New(env, "RODI Stage 2-3 - Native Addon + Core Framework"));
    
    std::cout << "[C++] Native Addon 초기화 완료!" << std::endl;
    
    return exports;
}

// Node.js 모듈 등록
NODE_API_MODULE(hello, Init)