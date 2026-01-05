package main.opa_policies

deny_public_s3_buckets[msg] {
    resource := input.resource.aws_s3_bucket[name]
    resource.acl == "public-read"
    msg := sprintf("S3 bucket '%s' should not be public", [name])
}

deny_unencrypted_storage[msg] {
    resource := input.resource.aws_db_instance[name]
    resource.storage_encrypted == false
    msg := sprintf("Database instance '%s' must have encrypted storage", [name])
}

deny_weak_passwords[msg] {
    resource := input.resource.aws_db_instance[name]
    not resource.password_length
    msg := sprintf("Database '%s' must enforce strong password policy", [name])
}

deny_missing_backup[msg] {
    resource := input.resource.aws_db_instance[name]
    resource.backup_retention_period == 0
    msg := sprintf("Database '%s' must have backup enabled", [name])
}

deny_unrestricted_ingress[msg] {
    resource := input.resource.aws_security_group[name]
    rule := resource.ingress[_]
    rule.cidr_blocks[_] == "0.0.0.0/0"
    rule.from_port == 22
    msg := sprintf("Security group '%s' allows SSH from anywhere", [name])
}

deny_http_only[msg] {
    resource := input.resource.aws_alb_listener[name]
    resource.protocol == "HTTP"
    not resource.default_action[_].redirect
    msg := sprintf("ALB listener '%s' should use HTTPS or redirect HTTP to HTTPS", [name])
}

deny_public_eks[msg] {
    resource := input.resource.aws_eks_cluster[name]
    resource.endpoint_public_access == true
    msg := sprintf("EKS cluster '%s' should not have public endpoint access", [name])
}

deny_missing_logging[msg] {
    resource := input.resource.aws_eks_cluster[name]
    not resource.enabled_cluster_log_types
    msg := sprintf("EKS cluster '%s' must have logging enabled", [name])
}

# Docker security policies
deny_root_containers[msg] {
    resource := input.resource.docker_container[name]
    not resource.user
    msg := sprintf("Container '%s' should not run as root", [name])
}

deny_privileged_containers[msg] {
    resource := input.resource.docker_container[name]
    resource.privileged == true
    msg := sprintf("Container '%s' should not run in privileged mode", [name])
}

# Kubernetes security policies
deny_privileged_pods[msg] {
    pod := input.spec.template.spec
    container := pod.containers[_]
    container.securityContext.privileged == true
    msg := sprintf("Container '%s' in pod should not be privileged", [container.name])
}

deny_host_network[msg] {
    pod := input.spec.template.spec
    pod.hostNetwork == true
    msg := "Pod should not use host network"
}

deny_host_path_volumes[msg] {
    pod := input.spec.template.spec
    volume := pod.volumes[_]
    volume.hostPath
    msg := sprintf("Volume '%s' should not use hostPath", [volume.name])
}

deny_missing_resource_limits[msg] {
    pod := input.spec.template.spec
    container := pod.containers[_]
    not container.resources.limits
    msg := sprintf("Container '%s' should have resource limits", [container.name])
}

deny_missing_liveness_probe[msg] {
    pod := input.spec.template.spec
    container := pod.containers[_]
    not container.livenessProbe
    msg := sprintf("Container '%s' should have liveness probe", [container.name])
}

deny_missing_readiness_probe[msg] {
    pod := input.spec.template.spec
    container := pod.containers[_]
    not container.readinessProbe
    msg := sprintf("Container '%s' should have readiness probe", [container.name])
}

# Secret management policies
deny_hardcoded_secrets[msg] {
    resource := input[_]
    value := resource[key]
    is_string(value)
    contains(lower(key), "password")
    not contains(value, "$")
    not contains(value, "{")
    msg := sprintf("Hardcoded secret found in key '%s'", [key])
}

deny_plain_text_secrets[msg] {
    secret := input.data[key]
    not is_base64_encoded(secret)
    msg := sprintf("Secret '%s' should be base64 encoded", [key])
}

# Helper functions
is_base64_encoded(str) {
    # Simple check - real implementation would be more robust
    not contains(str, " ")
    not contains(str, "\n")
}

contains(str, substr) {
    indexof(str, substr) != -1
}

lower(str) = output {
    output := lower(str)
}
