// Memes etapes que GitHub Actions et GitLab CI : la logique est dans ci/*.sh
pipeline {
  agent { label 'tp-admin' }
  options {
    disableConcurrentBuilds()
    timeout(time: 90, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '10'))
  }
  environment {
    VAULT_ROLE_ID   = credentials('vault-role-id')
    VAULT_SECRET_ID = credentials('vault-secret-id')
  }
  stages {
    stage('Qualite')   { steps { sh 'rm -rf rapports && bash ci/qualite.sh' } }
    stage('SonarQube') { steps { sh 'bash ci/sonar.sh' } }
    stage('Securite')  { steps { sh 'bash ci/securite.sh' } }
    stage('Images, Trivy, Harbor') { steps { sh 'bash ci/images.sh' } }
    stage('Deploiement GitOps') {
      steps {
        withCredentials([gitUsernamePassword(credentialsId: 'depot-git')]) {
          sh 'bash ci/deployer.sh'
        }
      }
    }
  }
  post {
    always  { archiveArtifacts artifacts: 'rapports/**', allowEmptyArchive: true }
    success { sh 'bash ci/notifier.sh succes Jenkins "$BUILD_URL"' }
    failure { sh 'bash ci/notifier.sh echec Jenkins "$BUILD_URL"' }
  }
}
