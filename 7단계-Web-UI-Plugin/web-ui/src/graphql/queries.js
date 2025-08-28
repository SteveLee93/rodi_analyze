// queries.js - GraphQL 쿼리 정의
import { gql } from '@apollo/client';

// 로봇 상태 조회 쿼리
export const GET_ROBOT_STATUS = gql`
  query GetRobotStatus {
    robotStatus {
      status
      progress
      position {
        x
        y
        z
      }
      isMoving
    }
  }
`;

// 로봇 위치 조회 쿼리
export const GET_ROBOT_POSITION = gql`
  query GetRobotPosition {
    robotPosition {
      x
      y
      z
    }
  }
`;

// 프로그램 목록 조회 쿼리
export const GET_PROGRAMS = gql`
  query GetPrograms {
    programs {
      id
      name
      script
      createdAt
      updatedAt
    }
  }
`;

// 서비스 상태 조회 쿼리
export const GET_SERVICE_STATUSES = gql`
  query GetServiceStatuses {
    serviceStatuses {
      serviceName
      isRunning
      uptime
      messageStats {
        received
        processed
        errors
      }
    }
  }
`;

// 플러그인 목록 조회 쿼리
export const GET_PLUGINS = gql`
  query GetPlugins {
    plugins {
      id
      name
      version
      description
      enabled
    }
  }
`;

// 시스템 정보 조회 쿼리
export const GET_SYSTEM_INFO = gql`
  query GetSystemInfo {
    systemInfo {
      version
      uptime
      nodeVersion
      platform
    }
  }
`;