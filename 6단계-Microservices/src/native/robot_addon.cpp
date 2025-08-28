// robot_addon.cpp - RODI 4단계 로봇 시뮬레이터 Native Addon
#include "robot_addon.h"
#include <iostream>
#include <memory>

// 글로벌 로봇 시뮬레이터 인스턴스
std::unique_ptr<RobotSimulator> g_robot = nullptr;

/**
 * 로봇 시뮬레이터 초기화
 * JavaScript에서 robotAddon.init() 로 호출
 */
Napi::Boolean RobotInit(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    try {
        if (!g_robot) {
            g_robot = std::make_unique<RobotSimulator>();
            std::cout << "[Robot C++] 로봇 시뮬레이터 초기화 완료" << std::endl;
        }
        return Napi::Boolean::New(env, true);
    }
    catch (const std::exception& e) {
        std::cerr << "[Robot C++] 로봇 초기화 실패: " << e.what() << std::endl;
        return Napi::Boolean::New(env, false);
    }
}

/**
 * 로봇을 절대 위치로 이동
 * JavaScript에서 robotAddon.moveToPosition({x: 100, y: 200, z: 50}, 500) 로 호출
 */
Napi::Boolean RobotMoveToPosition(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (!g_robot) {
        Napi::Error::New(env, "로봇이 초기화되지 않았습니다").ThrowAsJavaScriptException();
        return Napi::Boolean::New(env, false);
    }
    
    if (info.Length() < 1 || !info[0].IsObject()) {
        Napi::TypeError::New(env, "위치 객체가 필요합니다").ThrowAsJavaScriptException();
        return Napi::Boolean::New(env, false);
    }
    
    Napi::Object posObj = info[0].As<Napi::Object>();
    
    // JavaScript 객체에서 C++ 구조체로 변환
    Position position;
    if (posObj.Has("x")) position.x = posObj.Get("x").As<Napi::Number>().DoubleValue();
    if (posObj.Has("y")) position.y = posObj.Get("y").As<Napi::Number>().DoubleValue();
    if (posObj.Has("z")) position.z = posObj.Get("z").As<Napi::Number>().DoubleValue();
    if (posObj.Has("rx")) position.rx = posObj.Get("rx").As<Napi::Number>().DoubleValue();
    if (posObj.Has("ry")) position.ry = posObj.Get("ry").As<Napi::Number>().DoubleValue();
    if (posObj.Has("rz")) position.rz = posObj.Get("rz").As<Napi::Number>().DoubleValue();
    
    // 속도 파라미터 처리 (기본값: 100)
    double speed = 100.0;
    if (info.Length() >= 2 && info[1].IsNumber()) {
        speed = info[1].As<Napi::Number>().DoubleValue();
    }
    
    bool success = g_robot->moveToPosition(position, speed);
    
    std::cout << "[Robot C++] moveToPosition: (" << position.x << ", " << position.y 
              << ", " << position.z << ") speed=" << speed << " result=" << success << std::endl;
    
    return Napi::Boolean::New(env, success);
}

/**
 * 로봇을 상대 위치로 이동
 * JavaScript에서 robotAddon.moveRelative({x: 10, y: -5, z: 0}) 로 호출
 */
Napi::Boolean RobotMoveRelative(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (!g_robot) {
        Napi::Error::New(env, "로봇이 초기화되지 않았습니다").ThrowAsJavaScriptException();
        return Napi::Boolean::New(env, false);
    }
    
    if (info.Length() < 1 || !info[0].IsObject()) {
        Napi::TypeError::New(env, "오프셋 객체가 필요합니다").ThrowAsJavaScriptException();
        return Napi::Boolean::New(env, false);
    }
    
    Napi::Object offsetObj = info[0].As<Napi::Object>();
    
    Position offset;
    if (offsetObj.Has("x")) offset.x = offsetObj.Get("x").As<Napi::Number>().DoubleValue();
    if (offsetObj.Has("y")) offset.y = offsetObj.Get("y").As<Napi::Number>().DoubleValue();
    if (offsetObj.Has("z")) offset.z = offsetObj.Get("z").As<Napi::Number>().DoubleValue();
    if (offsetObj.Has("rx")) offset.rx = offsetObj.Get("rx").As<Napi::Number>().DoubleValue();
    if (offsetObj.Has("ry")) offset.ry = offsetObj.Get("ry").As<Napi::Number>().DoubleValue();
    if (offsetObj.Has("rz")) offset.rz = offsetObj.Get("rz").As<Napi::Number>().DoubleValue();
    
    double speed = 100.0;
    if (info.Length() >= 2 && info[1].IsNumber()) {
        speed = info[1].As<Napi::Number>().DoubleValue();
    }
    
    bool success = g_robot->moveRelative(offset, speed);
    
    std::cout << "[Robot C++] moveRelative: (" << offset.x << ", " << offset.y 
              << ", " << offset.z << ") result=" << success << std::endl;
    
    return Napi::Boolean::New(env, success);
}

/**
 * 로봇 정지
 * JavaScript에서 robotAddon.stop() 로 호출
 */
Napi::Boolean RobotStop(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (!g_robot) {
        Napi::Error::New(env, "로봇이 초기화되지 않았습니다").ThrowAsJavaScriptException();
        return Napi::Boolean::New(env, false);
    }
    
    bool success = g_robot->stop();
    std::cout << "[Robot C++] stop: result=" << success << std::endl;
    
    return Napi::Boolean::New(env, success);
}

/**
 * 로봇 비상 정지
 * JavaScript에서 robotAddon.emergencyStop() 로 호출
 */
Napi::Boolean RobotEmergencyStop(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (!g_robot) {
        Napi::Error::New(env, "로봇이 초기화되지 않았습니다").ThrowAsJavaScriptException();
        return Napi::Boolean::New(env, false);
    }
    
    bool success = g_robot->emergencyStop();
    std::cout << "[Robot C++] emergencyStop: result=" << success << std::endl;
    
    return Napi::Boolean::New(env, success);
}

/**
 * 현재 로봇 위치 조회
 * JavaScript에서 robotAddon.getCurrentPosition() 로 호출
 */
Napi::Object RobotGetCurrentPosition(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (!g_robot) {
        Napi::Error::New(env, "로봇이 초기화되지 않았습니다").ThrowAsJavaScriptException();
        return Napi::Object::New(env);
    }
    
    Position position = g_robot->getCurrentPosition();
    
    Napi::Object result = Napi::Object::New(env);
    result.Set("x", Napi::Number::New(env, position.x));
    result.Set("y", Napi::Number::New(env, position.y));
    result.Set("z", Napi::Number::New(env, position.z));
    result.Set("rx", Napi::Number::New(env, position.rx));
    result.Set("ry", Napi::Number::New(env, position.ry));
    result.Set("rz", Napi::Number::New(env, position.rz));
    
    return result;
}

/**
 * 로봇 상태 조회
 * JavaScript에서 robotAddon.getStatus() 로 호출
 */
Napi::Object RobotGetStatus(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (!g_robot) {
        Napi::Error::New(env, "로봇이 초기화되지 않았습니다").ThrowAsJavaScriptException();
        return Napi::Object::New(env);
    }
    
    Napi::Object result = Napi::Object::New(env);
    result.Set("status", Napi::String::New(env, g_robot->getStatusString()));
    result.Set("isMoving", Napi::Boolean::New(env, g_robot->getStatus() == RobotStatus::MOVING));
    result.Set("progress", Napi::Number::New(env, g_robot->getProgress()));
    result.Set("lastError", Napi::String::New(env, g_robot->getLastError()));
    result.Set("isEmergencyStopped", Napi::Boolean::New(env, g_robot->isEmergencyStopped()));
    
    return result;
}

/**
 * 로봇을 홈 위치로 리셋
 * JavaScript에서 robotAddon.resetToHome() 로 호출
 */
Napi::Boolean RobotResetToHome(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    
    if (!g_robot) {
        Napi::Error::New(env, "로봇이 초기화되지 않았습니다").ThrowAsJavaScriptException();
        return Napi::Boolean::New(env, false);
    }
    
    g_robot->resetToHome();
    std::cout << "[Robot C++] resetToHome 완료" << std::endl;
    
    return Napi::Boolean::New(env, true);
}

/**
 * 모듈 초기화 함수
 * C++ 로봇 API 함수들을 JavaScript에서 사용할 수 있도록 등록
 */
Napi::Object Init(Napi::Env env, Napi::Object exports) {
    std::cout << "[Robot C++] RODI 4단계 Robot Addon 초기화 중..." << std::endl;
    
    // 로봇 API 함수들을 JavaScript 모듈에 등록
    exports.Set(Napi::String::New(env, "init"), 
                Napi::Function::New(env, RobotInit));
    
    exports.Set(Napi::String::New(env, "moveToPosition"), 
                Napi::Function::New(env, RobotMoveToPosition));
    
    exports.Set(Napi::String::New(env, "moveRelative"), 
                Napi::Function::New(env, RobotMoveRelative));
    
    exports.Set(Napi::String::New(env, "stop"), 
                Napi::Function::New(env, RobotStop));
    
    exports.Set(Napi::String::New(env, "emergencyStop"), 
                Napi::Function::New(env, RobotEmergencyStop));
    
    exports.Set(Napi::String::New(env, "getCurrentPosition"), 
                Napi::Function::New(env, RobotGetCurrentPosition));
    
    exports.Set(Napi::String::New(env, "getStatus"), 
                Napi::Function::New(env, RobotGetStatus));
    
    exports.Set(Napi::String::New(env, "resetToHome"), 
                Napi::Function::New(env, RobotResetToHome));
    
    // 모듈 메타 정보
    exports.Set(Napi::String::New(env, "version"), 
                Napi::String::New(env, "4.0.0"));
    
    exports.Set(Napi::String::New(env, "stage"), 
                Napi::String::New(env, "RODI Stage 4 - Robot API"));
    
    std::cout << "[Robot C++] Robot Addon 초기화 완료!" << std::endl;
    
    return exports;
}

// Node.js 모듈 등록
NODE_API_MODULE(robot, Init)