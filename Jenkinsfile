pipeline {
    agent any

    environment {
        DOCKER_IMAGE_BACKEND  = "fullstack-backend"
        DOCKER_IMAGE_FRONTEND = "fullstack-frontend"
        IMAGE_TAG             = "${BUILD_NUMBER}"
        REGISTRY              = "your-dockerhub-username"
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
                echo "Checked out branch: ${env.BRANCH_NAME}"
            }
        }

        stage('Install dependencies') {
            parallel {
                stage('Backend deps') {
                    steps {
                        dir('backend') {
                            sh 'npm ci'
                        }
                    }
                }
                stage('Frontend deps') {
                    steps {
                        dir('frontend') {
                            sh 'npm ci'
                        }
                    }
                }
            }
        }

        stage('Lint') {
            parallel {
                stage('Lint backend') {
                    steps {
                        dir('backend') {
                            sh 'npm run lint || true'
                        }
                    }
                }
                stage('Lint frontend') {
                    steps {
                        dir('frontend') {
                            sh 'npm run lint || true'
                        }
                    }
                }
            }
        }

        stage('Test') {
            steps {
                dir('backend') {
                    sh 'npm test'
                }
            }
            post {
                always {
                    junit allowEmptyResults: true,
                          testResults: 'backend/junit.xml'
                }
            }
        }

        stage('Security scan') {
            steps {
                dir('backend') {
                    sh 'npm audit --audit-level=high || true'
                }
                dir('frontend') {
                    sh 'npm audit --audit-level=high || true'
                }
            }
        }

        stage('Docker build') {
            parallel {
                stage('Build backend image') {
                    steps {
                        sh """
                            docker build \
                              -t ${REGISTRY}/${DOCKER_IMAGE_BACKEND}:${IMAGE_TAG} \
                              -t ${REGISTRY}/${DOCKER_IMAGE_BACKEND}:latest \
                              ./backend
                        """
                    }
                }
                stage('Build frontend image') {
                    steps {
                        sh """
                            docker build \
                              --build-arg VITE_API_URL=http://localhost:5001 \
                              -t ${REGISTRY}/${DOCKER_IMAGE_FRONTEND}:${IMAGE_TAG} \
                              -t ${REGISTRY}/${DOCKER_IMAGE_FRONTEND}:latest \
                              ./frontend
                        """
                    }
                }
            }
        }

        stage('Docker push') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_PASS'
                )]) {
                    sh 'echo $DOCKER_PASS | docker login -u $DOCKER_USER --password-stdin'
                    sh "docker push ${REGISTRY}/${DOCKER_IMAGE_BACKEND}:${IMAGE_TAG}"
                    sh "docker push ${REGISTRY}/${DOCKER_IMAGE_BACKEND}:latest"
                    sh "docker push ${REGISTRY}/${DOCKER_IMAGE_FRONTEND}:${IMAGE_TAG}"
                    sh "docker push ${REGISTRY}/${DOCKER_IMAGE_FRONTEND}:latest"
                }
            }
        }

        stage('Deploy') {
            steps {
                sh """
                    docker compose down || true
                    IMAGE_TAG=${IMAGE_TAG} docker compose up -d --build
                """
            }
            post {
                failure {
                    echo 'Deploy failed — triggering rollback'
                    sh """
                        IMAGE_TAG=\$(expr ${IMAGE_TAG} - 1) docker compose up -d
                    """
                }
            }
        }

        stage('Health check') {
            steps {
                sh '''
                    echo "Waiting for services..."
                    sleep 15
                    curl -f http://localhost:5001/health || exit 1
                    echo "Health check passed"
                '''
            }
        }
    }

    post {
        success {
            echo "Pipeline succeeded — build ${BUILD_NUMBER} deployed"
        }
        failure {
            echo "Pipeline failed — check logs above"
        }
        always {
            sh 'docker logout || true'
            cleanWs()
        }
    }
}