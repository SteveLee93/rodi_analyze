// apollo-client.js - Apollo GraphQL 클라이언트 설정
import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';

// GraphQL 서버 연결 설정
const httpLink = createHttpLink({
  uri: 'http://localhost:4000/graphql',
  credentials: 'include'
});

// Apollo Client 생성
export const apolloClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      errorPolicy: 'all',
    },
  },
});