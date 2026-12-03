@echo off
setlocal
if not defined JAVA_HOME (
    for /d %%J in ("%ProgramFiles%\Microsoft\jdk-17*") do if exist "%%~fJ\bin\java.exe" set "JAVA_HOME=%%~fJ"
)
if defined JAVA_HOME (
    if not exist "%JAVA_HOME%\bin\java.exe" (
        echo JAVA_HOME does not point to a usable Java installation: %JAVA_HOME%
        exit /b 1
    )
    set "PATH=%JAVA_HOME%\bin;%PATH%"
)
set "LOCAL_MVN=%~dp0.tools\apache-maven-3.10.2\bin\mvn.cmd"
if exist "%LOCAL_MVN%" (
    call "%LOCAL_MVN%" %*
    exit /b %ERRORLEVEL%
)

set "SYSTEM_MVN="
for /f "delims=" %%M in ('where.exe mvn.cmd 2^>nul') do (
    if /I not "%%~fM"=="%~f0" (
        set "SYSTEM_MVN=%%~fM"
        goto :run_system_maven
    )
)
echo Maven was not found in .tools or on PATH. Install Maven 3.6.3 or newer.
exit /b 1

:run_system_maven
call "%SYSTEM_MVN%" %*
exit /b %ERRORLEVEL%
