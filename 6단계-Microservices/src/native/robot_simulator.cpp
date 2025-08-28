#include "robot_simulator.h"
#include <cmath>
#include <sstream>
#include <stdexcept>
#include <algorithm>

// 생성자
RobotSimulator::RobotSimulator() 
    : currentPosition(0, 0, 0, 0, 0, 0)
    , targetPosition(0, 0, 0, 0, 0, 0)
    , status(RobotStatus::IDLE)
    , maxSpeed(1000.0)
    , acceleration(500.0)
    , isMoving(false)
    , workspaceMin(-1000, -1000, -100, -180, -180, -180)
    , workspaceMax(1000, 1000, 1000, 180, 180, 180) {
}

// 소멸자
RobotSimulator::~RobotSimulator() {
}

// 위치가 유효한지 검사
bool RobotSimulator::isPositionValid(const Position& pos) {
    return isInWorkspace(pos);
}

// 두 위치 간 거리 계산
double RobotSimulator::calculateDistance(const Position& from, const Position& to) {
    double dx = to.x - from.x;
    double dy = to.y - from.y;
    double dz = to.z - from.z;
    return sqrt(dx*dx + dy*dy + dz*dz);
}

// 위치 검증
void RobotSimulator::validatePosition(const Position& pos) {
    if (!isPositionValid(pos)) {
        std::ostringstream oss;
        oss << "Position out of workspace: (" 
            << pos.x << ", " << pos.y << ", " << pos.z << ")";
        throw std::invalid_argument(oss.str());
    }
}

// 절대 위치로 이동
bool RobotSimulator::moveToPosition(const Position& position, double speed) {
    try {
        if (status == RobotStatus::EMERGENCY_STOP) {
            lastError = "Cannot move: Emergency stop is active";
            return false;
        }
        
        validatePosition(position);
        
        if (speed <= 0 || speed > maxSpeed) {
            std::ostringstream oss;
            oss << "Invalid speed: " << speed << " (max: " << maxSpeed << ")";
            lastError = oss.str();
            return false;
        }
        
        targetPosition = position;
        status = RobotStatus::MOVING;
        isMoving = true;
        lastError.clear();
        
        // 시뮬레이션을 위해 즉시 이동 (실제로는 시간이 걸림)
        currentPosition = targetPosition;
        status = RobotStatus::IDLE;
        isMoving = false;
        
        return true;
    }
    catch (const std::exception& e) {
        lastError = e.what();
        status = RobotStatus::ERROR;
        isMoving = false;
        return false;
    }
}

// 상대 위치로 이동
bool RobotSimulator::moveRelative(const Position& offset, double speed) {
    Position newPosition = currentPosition;
    newPosition.x += offset.x;
    newPosition.y += offset.y;
    newPosition.z += offset.z;
    newPosition.rx += offset.rx;
    newPosition.ry += offset.ry;
    newPosition.rz += offset.rz;
    
    return moveToPosition(newPosition, speed);
}

// 이동 정지
bool RobotSimulator::stop() {
    if (isMoving) {
        // 현재 위치에서 정지
        targetPosition = currentPosition;
        isMoving = false;
        status = RobotStatus::IDLE;
        lastError.clear();
        return true;
    }
    return false;
}

// 비상 정지
bool RobotSimulator::emergencyStop() {
    isMoving = false;
    status = RobotStatus::EMERGENCY_STOP;
    lastError = "Emergency stop activated";
    return true;
}

// 현재 위치 반환
Position RobotSimulator::getCurrentPosition() const {
    return currentPosition;
}

// 목표 위치 반환
Position RobotSimulator::getTargetPosition() const {
    return targetPosition;
}

// 현재 상태 반환
RobotStatus RobotSimulator::getStatus() const {
    return status;
}

// 상태를 문자열로 반환
std::string RobotSimulator::getStatusString() const {
    switch (status) {
        case RobotStatus::IDLE: return "IDLE";
        case RobotStatus::MOVING: return "MOVING";
        case RobotStatus::ERROR: return "ERROR";
        case RobotStatus::EMERGENCY_STOP: return "EMERGENCY_STOP";
        default: return "UNKNOWN";
    }
}

// 이동 진행률 반환 (0-100)
double RobotSimulator::getProgress() const {
    if (!isMoving) return 100.0;
    
    double totalDistance = calculateDistance(currentPosition, targetPosition);
    if (totalDistance == 0) return 100.0;
    
    // 시뮬레이션에서는 즉시 완료로 처리
    return 100.0;
}

// 마지막 에러 메시지 반환
std::string RobotSimulator::getLastError() const {
    return lastError;
}

// 최대 속도 설정
void RobotSimulator::setMaxSpeed(double speed) {
    if (speed > 0) {
        maxSpeed = speed;
    }
}

// 가속도 설정
void RobotSimulator::setAcceleration(double acc) {
    if (acc > 0) {
        acceleration = acc;
    }
}

// 작업 공간 설정
void RobotSimulator::setWorkspace(const Position& min, const Position& max) {
    workspaceMin = min;
    workspaceMax = max;
}

// 시뮬레이션 업데이트
void RobotSimulator::update(double deltaTime) {
    if (!isMoving) return;
    
    // 실시간 시뮬레이션 로직 (실제 구현에서는 점진적 이동)
    // 현재는 단순화하여 즉시 완료
    if (status == RobotStatus::MOVING) {
        currentPosition = targetPosition;
        status = RobotStatus::IDLE;
        isMoving = false;
    }
}

// 작업 공간 내 위치인지 확인
bool RobotSimulator::isInWorkspace(const Position& pos) const {
    return (pos.x >= workspaceMin.x && pos.x <= workspaceMax.x &&
            pos.y >= workspaceMin.y && pos.y <= workspaceMax.y &&
            pos.z >= workspaceMin.z && pos.z <= workspaceMax.z &&
            pos.rx >= workspaceMin.rx && pos.rx <= workspaceMax.rx &&
            pos.ry >= workspaceMin.ry && pos.ry <= workspaceMax.ry &&
            pos.rz >= workspaceMin.rz && pos.rz <= workspaceMax.rz);
}

// 비상 정지 상태인지 확인
bool RobotSimulator::isEmergencyStopped() const {
    return status == RobotStatus::EMERGENCY_STOP;
}

// 비상 정지 해제
void RobotSimulator::resetEmergencyStop() {
    if (status == RobotStatus::EMERGENCY_STOP) {
        status = RobotStatus::IDLE;
        lastError.clear();
    }
}

// 시스템 정보 반환
std::map<std::string, double> RobotSimulator::getSystemInfo() const {
    std::map<std::string, double> info;
    info["max_speed"] = maxSpeed;
    info["acceleration"] = acceleration;
    info["is_moving"] = isMoving ? 1.0 : 0.0;
    info["status_code"] = static_cast<double>(status);
    info["progress"] = getProgress();
    return info;
}

// 홈 위치로 리셋
void RobotSimulator::resetToHome() {
    currentPosition = Position(0, 0, 0, 0, 0, 0);
    targetPosition = currentPosition;
    status = RobotStatus::IDLE;
    isMoving = false;
    lastError.clear();
}